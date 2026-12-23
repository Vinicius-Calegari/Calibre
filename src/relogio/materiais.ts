import { CanvasTexture, Color, DoubleSide, Material, Mesh, MeshPhysicalMaterial, Object3D, SRGBColorSpace, Vector2 } from 'three';
import { faixas, perlage, escovado, couro } from './texturas.ts';

export function criarMateriais() {
  const tiras = faixas();
  const perolas = perlage();
  const riscos = escovado();
  perolas.repeat.set(1 / 3.6, 1 / 3.6);
  perolas.offset.set(0.5, 0.5);
  tiras.repeat.set(0.55, 0.55);
  tiras.rotation = 0.5;
  riscos.repeat.set(0.5, 0.5);

  const telaMostrador = document.createElement('canvas');
  telaMostrador.width = telaMostrador.height = 2048;
  const mapaMostrador = new CanvasTexture(telaMostrador);
  mapaMostrador.colorSpace = SRGBColorSpace;
  mapaMostrador.anisotropy = 16;
  const mapaCouro = couro('#5a3826');

  const metal = (cor: string, aspereza: number, extra: object = {}) =>
    new MeshPhysicalMaterial({ color: cor, metalness: 1, roughness: aspereza, ...extra });

  return {
    latao: metal('#dcb467', 0.3, { roughnessMap: riscos }),
    lataoPolido: metal('#e7c47c', 0.14),
    aco: metal('#dde1e6', 0.16),
    acoClaro: metal('#f2f4f8', 0.3, { emissive: '#1d222b' }), // a roda de escape é pequena: precisa aparecer
    acoEscuro: metal('#7d838c', 0.34),
    rodio: metal('#ccd1d8', 0.42, { map: tiras, bumpMap: tiras, bumpScale: 0.6 }),
    platina: metal('#c5c9cf', 0.45, { map: perolas }),
    azulado: metal('#2f55c4', 0.2),
    mola: metal('#8fa2c8', 0.3, { side: DoubleSide }),
    espiral: metal('#c7d0e8', 0.25, { side: DoubleSide }),
    rubi: new MeshPhysicalMaterial({ color: '#c4124a', roughness: 0.08, clearcoat: 1, emissive: '#4a0014' }),
    caixa: metal('#d9dde2', 0.26, { roughnessMap: riscos }),
    polido: metal('#e8ebef', 0.07),
    ponteiro: metal('#e9ebee', 0.12),
    segundos: new MeshPhysicalMaterial({ color: '#e0531f', roughness: 0.3, metalness: 0.4, clearcoat: 1 }),
    lume: new MeshPhysicalMaterial({ color: '#eef3e2', roughness: 0.6, emissive: '#39452f' }),
    mostrador: new MeshPhysicalMaterial({ map: mapaMostrador, metalness: 0.12, roughness: 0.58, clearcoat: 0.18, clearcoatRoughness: 0.2, envMapIntensity: 0.6 }),
    couro: new MeshPhysicalMaterial({ map: mapaCouro, roughness: 0.75, sheen: 0.4, sheenRoughness: 0.6 }),
    safira: new MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0,
      metalness: 0,
      transparent: true,
      opacity: 0.1,
      clearcoat: 1,
      clearcoatNormalScale: new Vector2(1, 1),
      depthWrite: false,
      envMapIntensity: 1.8,
    }),
  };
}

export type Materiais = ReturnType<typeof criarMateriais>;

const APAGADO = new Color('#0b1119');

/**
 * Dá a um grupo cópias próprias dos materiais, para poder apagar ou esmaecer
 * só aquela parte do relógio.
 */
export function controlarGrupo(grupo: Object3D) {
  const copias = new Map<Material, MeshPhysicalMaterial>();
  grupo.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const original = o.material as MeshPhysicalMaterial;
    let copia = copias.get(original);
    if (!copia) {
      copia = original.clone();
      copia.userData = { cor: copia.color.clone(), opacidade: copia.opacity, transparente: copia.transparent, reflexo: copia.envMapIntensity };
      copias.set(original, copia);
    }
    o.material = copia;
  });
  const lista = [...copias.values()];
  let ultimoApagar = -1;
  let ultimaOpacidade = -1;
  return {
    materiais: lista,
    /** Troca a cor-base das cópias de um material do relógio. */
    recolorir(original: Material, cor: Color) {
      const m = copias.get(original);
      if (!m) return;
      (m.userData.cor as Color).copy(cor);
      ultimoApagar = -1;
    },
    ajustar(apagar: number, opacidade: number) {
      grupo.visible = opacidade > 0.01;
      if (Math.abs(apagar - ultimoApagar) < 0.002 && Math.abs(opacidade - ultimaOpacidade) < 0.002) return;
      ultimoApagar = apagar;
      ultimaOpacidade = opacidade;
      for (const m of lista) {
        m.color.copy(m.userData.cor as Color).lerp(APAGADO, apagar * 0.78);
        m.envMapIntensity = (m.userData.reflexo as number) * (1 - apagar * 0.6);
        const transparente = (m.userData.transparente as boolean) || opacidade < 0.99;
        if (m.transparent !== transparente) {
          m.transparent = transparente;
          m.needsUpdate = true;
        }
        m.opacity = (m.userData.opacidade as number) * opacidade;
      }
    },
  };
}
export type Controle = ReturnType<typeof controlarGrupo>;
