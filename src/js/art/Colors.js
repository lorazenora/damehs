const COLORS = Object.freeze({
  player: {
    bodyFill: '#5B9BD5',
    bodyHighlight: '#8EC8F2',
    bodyShadow: '#3A6FA0',
    outline: '#1E3A5C',
    legs: '#F5D6A8',
    legsShadow: '#D4A76A'
  },
  ui: {
    heartFull: '#E63946',
    heartOutline: '#9B1B24',
    heartEmpty: '#4A4A4A',
    gold: '#FFD700',
    dialogueBg: '#FFF8E7',
    dialogueBorder: '#8B6914',
    dialogueInnerBorder: '#D4A76A',
    textPrimary: '#1A1A1A',
    menuBg: '#2D1B4E',
    buttonNormal: '#6B3FA0',
    buttonHover: '#8B5FD0',
    buttonPressed: '#5A2E90',
    menuText: '#F5F0E8',
    damageFlash: '#FFFFFF',
    criticalHit: '#FF6B35',
    heal: '#4CAF50'
  },
  logo: {
    D: '#E63946', A: '#5B9BD5', M: '#FFD700',
    E: '#4CAF50', H: '#FF6B35', S: '#8B5FD0'
  },
  village: {
    skyTop: '#87CEEB', skyBottom: '#B8E0F5', sun: '#FFE082',
    grass: '#4CAF50', grassDark: '#2E7D32', dirt: '#D4A574',
    pathOutline: '#A0826D', hutWood: '#8D6E43', hutRoof: '#C62828',
    door: '#3E2B18', lantern: '#FFE082'
  },
  tutorial: {
    bgTop: '#E8D5F5', bgBottom: '#F5E6FF',
    floor: '#D4B8E8', neural: '#C49FDE', glow: '#E0AAFF'
  },
  goblinLair: {
    bgDeep: '#0D1A0D', bg: '#1A2E1A', rock: '#2D4A2D',
    stalactite: '#4A6741', torchInner: '#FFE082', torchOuter: '#FF9F43',
    mushroom: '#7FFF00', ground: '#3D2B1F', rockDetail: '#5A4A3A'
  },
  cowboyDesert: {
    skyTop: '#C04000', skyMid: '#FF8C42', skyLow: '#FFB347',
    sun: '#FFD700', sand: '#EDC9AF', sandShadow: '#C4956A',
    mesa: '#B5651D', mesaOutline: '#7A3B0F',
    cactus: '#2D5A27', cactusOutline: '#1A3A18', tumbleweed: '#A0826D'
  },
  stormZone: {
    sky: '#1C1C2E', cloudBack: '#374151', cloudMid: '#4B5563',
    cloudFront: '#6B7280', lightningCore: '#FFFFFF', lightningGlow: '#F0E68C',
    rain: '#6BA3D6', ground: '#2C3E50', puddle: '#3498DB'
  },
  techLab: {
    bg: '#0A0A1A', gridLines: '#1A3A5C', terminalGreen: '#00FF41',
    scanLine: '#00FF41', circuit: '#FF6B00', screenGlow: '#4FC3F7',
    metal: '#78909C', metalDark: '#546E7A'
  },
  brainFortress: {
    bg: '#1A0A2E', fleshWall: '#CC6677', floor: '#993355',
    neuronPulse: '#FF1493', synapseFire: '#FF4500', iqGlow: '#FFD700',
    brainPink: '#FF69B4', brainDark: '#CC4466', brainHighlight: '#FF85A2',
    vein: '#8B0000', teeth: '#FFE0E0'
  },
  bosses: {
    goblin: { body: '#5A8C3C', light: '#7DB356', outline: '#2D4A1E', ear: '#8BC34A', teeth: '#E8E8A0' },
    cowboy: { body: '#D4A574', outline: '#5C3A1E', hat: '#6B4226', bandana: '#C62828', belt: '#5C3A1E' },
    rainCloud: { body: '#546E7A', highlight: '#78909C', outline: '#263238', eyes: '#E63946' },
    computer: { casing: '#B0BEC5', screen: '#0A0A1A', face: '#00FF41', error: '#FF0000', hover: '#4FC3F7' },
    evilBrain: { body: '#FF69B4', dark: '#CC4466', highlight: '#FF85A2', outline: '#6B1A30', eyes: '#FFD700', mouth: '#3A0A15' }
  },
  brainCell: { body: '#C966E8', highlight: '#E0AAFF', outline: '#7B2D8E' },
  wizard: { robe: '#2C1654', stars: '#FFD700', skin: '#F5D6A8', beard: '#E8E8E8', orb: '#E0AAFF', orbEdge: '#8B5FD0' }
});

export default COLORS;
