import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Malha3D, NomeCamada, ResultadoLetreiro } from '../dominio/tipos';

export type ModoCamera = '3d' | 'frontal';

export interface CoresPrevia {
  base: string;
  contorno: string;
  texto: string;
}

export class CenaPrevia3D {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer | null = null;
  private readonly cena: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controles: OrbitControls | null = null;
  private readonly grupoLetreiro: THREE.Group;
  private readonly materiais: Record<NomeCamada, THREE.MeshStandardMaterial>;
  private readonly malhasThree: Partial<Record<NomeCamada, THREE.Mesh>> = {};
  private readonly observadorTamanho: ResizeObserver;
  private idAnimacao: number | null = null;
  private modoCamera: ModoCamera = '3d';
  private larguraAtual = 200;
  private alturaAtual = 48;
  private espessuraAtual = 10;

  constructor(container: HTMLElement, coresIniciais: CoresPrevia) {
    this.container = container;
    this.cena = new THREE.Scene();
    this.cena.background = new THREE.Color('#eef0f6');

    const largura = Math.max(container.clientWidth, 320);
    const altura = Math.max(container.clientHeight, 280);
    this.camera = new THREE.PerspectiveCamera(36, largura / altura, 0.5, 4000);

    this.grupoLetreiro = new THREE.Group();
    this.cena.add(this.grupoLetreiro);

    this.materiais = {
      base: this.criarMaterial(coresIniciais.base),
      contorno: this.criarMaterial(coresIniciais.contorno),
      texto: this.criarMaterial(coresIniciais.texto),
    };

    this.configurarLuzes();

    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(largura, altura);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      this.renderer = renderer;

      const controles = new OrbitControls(this.camera, renderer.domElement);
      controles.enableDamping = true;
      controles.dampingFactor = 0.08;
      controles.minDistance = 40;
      controles.maxDistance = 1600;
      this.controles = controles;

      this.enquadrarCamera();
      this.iniciarLoop();
    } catch (erro) {
      console.warn('WebGL indisponível para a prévia 3D:', erro);
      container.innerHTML =
        '<div class="previa-sem-webgl">Prévia 3D indisponível neste navegador, mas a geração e exportação STL funcionam normalmente.</div>';
    }

    this.observadorTamanho = new ResizeObserver(() => this.redimensionar());
    this.observadorTamanho.observe(container);
  }

  private criarMaterial(corHex: string): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(corHex),
      roughness: 0.42,
      metalness: 0.04,
    });
  }

  private configurarLuzes(): void {
    const ambiente = new THREE.HemisphereLight('#ffffff', '#d8dce8', 1.25);
    this.cena.add(ambiente);

    const luzPrincipal = new THREE.DirectionalLight('#ffffff', 1.45);
    luzPrincipal.position.set(120, 180, 220);
    luzPrincipal.castShadow = true;
    luzPrincipal.shadow.mapSize.width = 1024;
    luzPrincipal.shadow.mapSize.height = 1024;
    this.cena.add(luzPrincipal);

    const luzRecorte = new THREE.DirectionalLight('#f4efff', 0.7);
    luzRecorte.position.set(-140, -60, 140);
    this.cena.add(luzRecorte);
  }

  private criarBufferGeometry(malha: Malha3D): THREE.BufferGeometry {
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.BufferAttribute(malha.posicoes, 3));
    geometria.setAttribute('normal', new THREE.BufferAttribute(malha.normais, 3));
    geometria.computeBoundingSphere();
    return geometria;
  }

  atualizarModelo(resultado: ResultadoLetreiro, reposicionarCamera = false): void {
    const camadas: NomeCamada[] = ['base', 'contorno', 'texto'];

    for (const nome of camadas) {
      const malha = resultado.malhas3D[nome];
      const existente = this.malhasThree[nome];
      const novaGeometria = this.criarBufferGeometry(malha);

      if (existente) {
        existente.geometry.dispose();
        existente.geometry = novaGeometria;
      } else {
        const mesh = new THREE.Mesh(novaGeometria, this.materiais[nome]);
        mesh.name = nome;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.grupoLetreiro.add(mesh);
        this.malhasThree[nome] = mesh;
      }
    }

    this.larguraAtual = resultado.dimensoesFinais.larguraMm;
    this.alturaAtual = resultado.dimensoesFinais.alturaMm;
    this.espessuraAtual = resultado.dimensoesFinais.espessuraTotalMm;

    if (reposicionarCamera) {
      this.enquadrarCamera();
    }
  }

  atualizarCores(cores: CoresPrevia): void {
    this.materiais.base.color.set(cores.base);
    this.materiais.contorno.color.set(cores.contorno);
    this.materiais.texto.color.set(cores.texto);
  }

  alternarModoCamera(): ModoCamera {
    this.modoCamera = this.modoCamera === '3d' ? 'frontal' : '3d';
    this.enquadrarCamera();
    return this.modoCamera;
  }

  reiniciarCamera(): void {
    this.enquadrarCamera();
  }

  obterModoCamera(): ModoCamera {
    return this.modoCamera;
  }

  private enquadrarCamera(): void {
    const dimensaoReferencia = Math.max(this.larguraAtual, this.alturaAtual * 2.2, 80);
    const distancia = dimensaoReferencia * 1.18;
    const alvoZ = this.espessuraAtual * 0.45;

    if (this.modoCamera === 'frontal') {
      this.camera.position.set(0, 0, distancia * 1.15);
    } else {
      // Ângulo 3/4 semelhante à referência visual: letreiro legível com relevo das 3 camadas visível.
      this.camera.position.set(-distancia * 0.28, -distancia * 0.22, distancia * 0.92);
    }

    this.camera.lookAt(0, 0, alvoZ);
    if (this.controles) {
      this.controles.target.set(0, 0, alvoZ);
      this.controles.update();
    }
  }

  private redimensionar(): void {
    if (!this.renderer) return;
    const largura = Math.max(this.container.clientWidth, 1);
    const altura = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = largura / altura;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(largura, altura);
  }

  private iniciarLoop(): void {
    const renderizar = () => {
      this.idAnimacao = window.requestAnimationFrame(renderizar);
      this.controles?.update();
      this.renderer?.render(this.cena, this.camera);
    };
    renderizar();
  }

  destruir(): void {
    if (this.idAnimacao !== null) {
      window.cancelAnimationFrame(this.idAnimacao);
    }
    this.observadorTamanho.disconnect();
    for (const nome of ['base', 'contorno', 'texto'] as NomeCamada[]) {
      this.malhasThree[nome]?.geometry.dispose();
      this.materiais[nome].dispose();
    }
    this.controles?.dispose();
    this.renderer?.dispose();
  }
}
