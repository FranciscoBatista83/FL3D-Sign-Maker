# Amostras STL

Esta pasta recebe os arquivos STL gerados pelo comando local:

```bash
npm run gerar-amostras
```

Cada texto gera três arquivos binários em milímetros com a mesma origem `(0, 0, 0)`:

- `<texto>-01-base.stl` (`Z = 0..3 mm`)
- `<texto>-02-contorno.stl` (`Z = 3..6 mm`)
- `<texto>-03-texto.stl` (`Z = 6..10 mm`)

Textos gerados por padrão: `@FL3DSignMaker`, `João`, `Açúcar` e `coração`.
Os `.stl` são ignorados no Git pelo `.gitignore` e podem ser recriados a qualquer momento com o script acima.
