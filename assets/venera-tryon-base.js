/* Development demo only. A production photo needs its own rights and calibration.
   Anchors: cuticle x/y, rotation, plate width/length, side bias in a 420 × 480 view. */
(() => {
  const anchors = {
    little: [108,   162.5, -4, 20,   23, -0.03],
    ring:   [166,    99,   -2, 23,   27,  0.02],
    middle: [212.5,  74.5,  0, 25.5, 29,  0.01],
    index:  [269.5,  95,    2, 23,   24, -0.02],
    thumb:  [336.75,238.5, 23, 20.25,32,  0.13],
  };
  Object.values(anchors).forEach(Object.freeze);
  window.VeneraTryonBase = Object.freeze({
    id: 'ai-development-base-20261129',
    src: 'assets/photos/studio-hand.webp',
    sourceSize: Object.freeze([840,960]),
    generated: true,
    disclosure: 'Результат ориентировочный',
    plainAlt: 'Демонстрационная кисть без виртуально нанесённого покрытия.',
    anchors: Object.freeze(anchors),
    zoomCrop: Object.freeze({x:72,y:8,w:316,h:255}),
  });
})();
