<p align="center"><img src="icons/icon.svg" width="120" alt="SUB"></p>

<h1 align="center">Multilingual Subtitles</h1>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/badge/Download-latest%20release-ffd866?style=for-the-badge" alt="Download latest release"></a>
</p>

Una tontería vibecodeada porque quería ver **Heidi en alemán** con subtítulos medio decentes para practicar.

*A silly vibecoded thing, because I wanted to watch Heidi in German with half-decent subtitles to practise.*

![Subtítulos en alemán y español a la vez](store/1-two-languages-1280x800.png)

## Qué hace

- **Dos idiomas a la vez** en YouTube, uno encima del otro.
- **Frases enteras**, no palabra a palabra (si los subtítulos traen puntuación; los automáticos de Heidi no la traen, qué le vamos a hacer).
- **Clic en una palabra**: pausa el vídeo y abre el diccionario.
- Vale con subtítulos del creador y automáticos. Si falta el segundo idioma, lo traduce YouTube.
- Inglés, chino, hindi, español, francés, árabe, portugués y alemán.

El botón **SUB** del reproductor la enciende y la apaga; la flecha de al lado abre los ajustes.
Atajos: `Alt+G` encender/apagar, `Alt+E` mostrar/ocultar el idioma de abajo.

## Instalar

1. Descarga el ZIP de la [última release](../../releases/latest) y descomprímelo en una carpeta que no vayas a borrar.
2. Abre `opera://extensions` o `chrome://extensions` y activa el modo de desarrollador.
3. Pulsa "Cargar descomprimida" y elige esa carpeta.

Probada en Opera GX. En Chrome y Edge debería ir igual, pero no está probada.

## Límites

- El vídeo necesita subtítulos en el idioma de arriba.
- No funciona en Shorts.
- Depende de cómo carga YouTube los subtítulos: si lo cambian, puede romperse.

## Crear el ZIP

```
python build.py
```

---

No tiene relación con YouTube ni con Google. [Privacidad](PRIVACY.md): no recoge nada.
Captura: *Sintel*, © Blender Foundation, [durian.blender.org](https://durian.blender.org) (CC BY 3.0).
