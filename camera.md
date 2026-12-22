# Перспективная камера

Для пролёта через арки, обхода объекта или смены высоты возьми [camera.js](../assets/camera.js). Он даёт положение камеры, направление взгляда и перспективную проекцию. В комплекте нет библиотеки Three.js, моделей или текстур. Для плоских слоёв с небольшим сдвигом достаточно [data-move](engine.md).

## Пролёт через серию створов

Скопируй stage.css, stage.js и camera.js в одну папку с этим HTML. Открой файл прямо в браузере. Для своего сайта добавь смысловой центр композиции, материалы, освещение, заголовок и действие.

```html
<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Пролёт через арки</title>
<link rel="stylesheet" href="stage.css">
<style>body{margin:0}canvas{position:absolute;inset:0;width:100%;height:100%}</style>
<main data-ps><div class="ps-stage">
  <section id="arches" class="ps-scene" data-hold="3">
    <canvas role="img" aria-label="Путь через светящиеся арки"></canvas>
  </section>
</div></main>
<script src="stage.js"></script>
<script src="camera.js"></script>
<script>
const rig = ParallaxStudio.camera([
  {p:0,   position:[0,0,6],     target:[0,0,-6],  fov:56},
  {p:.45, position:[.7,.4,-2], target:[0,0,-12], fov:63, roll:5},
  {p:.55, position:[.7,.4,-2], target:[0,0,-12], fov:63, roll:5},
  {p:1,   position:[0,0,-13],   target:[0,0,-22], fov:48}
])
const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
ParallaxStudio.mount('[data-ps]', {
  render({p,still,w,h}) {
    if (!w || !h || !ctx) return
    const d = Math.min(devicePixelRatio,2)
    const W = Math.round(w*d), H = Math.round(h*d)
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W
      canvas.height = H
    }
    ctx.setTransform(W/w,0,0,H/h,0,0)
    ctx.lineCap = 'round'
    ctx.fillStyle = '#091620'
    ctx.fillRect(0,0,w,h)
    const project = rig.at(still ? .5 : p).projector(w,h,.15)
    for (let z=-50; z<=3; z+=3) {
      const path = [[-2,-2,z],[-2,1,z],[-1,2,z],[1,2,z],[2,1,z],[2,-2,z]]
      ctx.strokeStyle = 'hsl('+(170-z)+' 80% 64%)'
      for (let i=1; i<path.length; i++) {
        const line = project.segment(path[i-1],path[i])
        if (!line) continue
        const [a,b] = line
        ctx.beginPath()
        ctx.lineWidth = Math.min(16, .018*(a.scale+b.scale))
        ctx.moveTo(a.x,a.y)
        ctx.lineTo(b.x,b.y)
        ctx.stroke()
      }
    }
  }
})
</script>
</html>
```

## Как поставить камеру

- Создай маршрут один раз. У каждого ключа есть доля прокрутки `p` от 0 до 1 и `position` в мировых координатах XYZ. Укажи `target` для точки взгляда, `fov` для вертикального угла обзора в градусах и `roll` для крена в градусах. По умолчанию это [0,0,0], 45 и 0. Вверх направлена ось Y.
- Расположи ключи строго по возрастанию `p`. Камера плавно проходит промежуточные точки. На краях пути камера плавно останавливается. Две одинаковые позы с разными значениями `p` дают паузу. Для облёта расставь промежуточные ключи по дуге. Две противоположные точки зададут путь через центр.
- Камера и цель должны оставаться разнесены вдоль всего пути. Для взгляда сверху задай вторым аргументом `{up:[0,0,-1]}`. Выбери ось, которую направление взгляда не пересекает, иначе горизонт может перевернуться.
- В одной сцене можно отсчитывать движение по `phase`, для общего маршрута используй `p`. Если холст общий для двух сцен, во время перехода обновляй его только при `current`. В режиме `still` выбери выразительный неподвижный вид, для узкого экрана при необходимости создай другой маршрут. Размести важные подписи и кнопки в HTML.
- `project(x,y,z)` возвращает координаты в пикселях, глубину вдоль взгляда `depth` и число пикселей на единицу мира `scale`. За ближней плоскостью результат равен `null`. Для отрезка используй `project.segment(a,b)`, где концы заданы массивами XYZ. Он обрежет ребро по ближней плоскости. Боковые границы обрезает сам холст. Для непрозрачных объектов со сложными пересечениями используй рендерер с буфером глубины.

## В существующей сцене Three.js

Передай обычную PerspectiveCamera без смещения окна и преобразованного родителя. Внутри обработчика сцены поза синхронизируется с прокруткой. Размер буфера рендерера обновляй при изменении размеров сцены.

```js
function render({p, still, current, w, h}) {
  if (!current || !w || !h) return
  rig.at(still ? .5 : p).applyTo(camera, w, h)
  renderer.render(world, camera)
}
```

`applyTo` обновляет позицию, ось верха, направление взгляда, угол обзора и пропорции кадра. Параметры near и far задай у самой камеры. Для совмещения с проекцией Canvas оставь zoom равным 1 и передай тот же near третьим аргументом projector. Проверь пролёт вперёд и назад, положение горизонта и видимость объекта в крайних точках.
