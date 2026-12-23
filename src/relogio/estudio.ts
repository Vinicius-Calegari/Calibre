// Um estúdio de foto feito de retângulos de luz: é ele que aparece refletido nos metais.
import { BackSide, Color, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry, type WebGLRenderer } from 'three';

export function criarEstudio(renderer: WebGLRenderer) {
  const cena = new Scene();
  cena.add(new Mesh(new SphereGeometry(20, 32, 16), new MeshBasicMaterial({ color: '#474c55', side: BackSide })));
  const luz = (cor: string, forca: number, largura: number, altura: number, x: number, y: number, z: number) => {
    const p = new Mesh(new PlaneGeometry(largura, altura), new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca) }));
    p.position.set(x, y, z);
    p.lookAt(0, 0, 0);
    cena.add(p);
  };
  luz('#ffffff', 5, 9, 5, 0, 11, 6);
  luz('#dfe9ff', 3, 3, 14, -11, 1, 3);
  luz('#fff1df', 2.4, 3, 14, 11, -1, 4);
  luz('#ffffff', 1.6, 12, 3, 0, -10, 6);
  luz('#ffffff', 3, 8, 4, 3, 7, -10);
  luz('#cfd8ea', 1.5, 6, 10, -8, -3, -9);
  luz('#ffffff', 1.1, 5, 5, 0, 0, 14);
  luz('#eef2ff', 1.5, 7, 7, 5, 2, -13); // quem olha o fundo também precisa de reflexo
  const pmrem = new PMREMGenerator(renderer);
  const textura = pmrem.fromScene(cena, 0.03).texture;
  pmrem.dispose();
  return textura;
}
