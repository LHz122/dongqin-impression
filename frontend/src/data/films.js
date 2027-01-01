export const films = [
  {
    id: 'coast',
    productId: 7,
    shortName: '听海保温杯',
    title: '听海随行保温杯',
    tag: 'OCEAN SERIES · 480 mL',
    tagline: '把东秦的海，带在身边。',
    duration: '0:15',
    src: '/coast.mp4',
    mobileSrc: '/coast-mobile.mp4',
    poster: '/spots/coast-poster.jpg'
  },
  {
    id: 'notebook',
    productId: 3,
    shortName: '钟楼笔记本',
    title: '钟楼烫金笔记本',
    tag: 'STATIONERY · A5 96 SHEETS',
    tagline: '把课堂与灵感，装订成册。',
    duration: '0:12',
    src: '/spots/notebook.mp4',
    poster: '/spots/notebook-poster.jpg'
  },
  {
    id: 'glass',
    productId: 12,
    shortName: '逐浪玻璃杯',
    title: '逐浪磨砂玻璃杯',
    tag: 'COASTAL GLASS · 400 mL',
    tagline: '把夏日的海浪，装进清透杯身。',
    duration: '0:12',
    src: '/spots/glass.mp4',
    poster: '/spots/glass-poster.jpg'
  },
  {
    id: 'tote',
    productId: 1,
    shortName: '山海帆布袋',
    title: '山海相伴帆布袋',
    tag: 'CAMPUS CARRY · 36×40 CM',
    tagline: '背起一片山海，去赴八点早课。',
    duration: '0:12',
    src: '/spots/tote.mp4',
    poster: '/spots/tote-poster.jpg'
  }
]

export function filmForProduct(id) {
  return films.find(f => f.productId === id) || null
}
