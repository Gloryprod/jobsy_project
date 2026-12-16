import {
  AdditiveBlending,
  AlwaysStencilFunc,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ColorManagement,
  CylinderGeometry,
  EqualStencilFunc,
  Group,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  ReplaceStencilOp,
  Scene,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type Material,
} from "three";
import { RANGS_PAR_DEFAUT } from "@/lib/progression";

/*
 * Le portail de l'accueil (lot A1, D51, plans/pending/animations.md). Chargé à la demande sur l'accueil seulement.
 * Au repos, la scène ressemble au portail fixe dessiné en CSS (Portail.tsx) : elle le remplace en fondu, puis s'éveille.
 * Le portail a un rayon de 1 dans son repère ; disposer() le place et le met à l'échelle comme le portail fixe.
 */

// Les couleurs sont écrites telles quelles (valeurs sRGB du thème), sans conversion
ColorManagement.enabled = false;

const CHAMP = 50; // angle de vue vertical, en degrés
const RECUL = 7; // distance de la caméra au plan du portail, au repos
const PROFONDEUR = 24; // longueur du tunnel, en rayons du portail
const SEGMENT = Math.PI / 3;
const ECART = (4 * Math.PI) / 180; // espace entre deux segments de l'anneau
const NUIT = "#060B26";

const borne = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
const transition = (debut: number, fin: number, x: number) => {
  const t = borne((x - debut) / (fin - debut));
  return t * t * (3 - 2 * t);
};
const lisser = (actuel: number, cible: number, raideur: number, dt: number) => actuel + (cible - actuel) * (1 - Math.exp(-raideur * dt));
const ceder = () => new Promise<void>((suite) => setTimeout(suite, 0));

const SOMMET_UV = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

export type ScenePortail = {
  /** Arrête ou relance le mouvement automatique (WCAG 2.2.2). Le défilement fait toujours avancer la caméra. */
  mettreEnPause(pause: boolean): void;
  /** Plonge dans le portail en 300 ms. Faux en pause ou après destruction : la page change alors sans attendre. */
  plonger(): boolean;
  detruire(): void;
};

type Options = {
  canvas: HTMLCanvasElement;
  /** Le haut de page : sa position règle la plongée au défilement, et la scène s'arrête quand il sort de l'écran. */
  zone: HTMLElement;
  /** Appareil trop lent ou contexte WebGL perdu : la page revient au portail fixe. */
  surAbandon: () => void;
};

/** Crée la scène une fois ses shaders compilés, ou renvoie null sans WebGL (le portail fixe reste alors affiché). */
export async function creerScenePortail({ canvas, zone, surAbandon }: Options): Promise<ScenePortail | null> {
  // Chaque étape lourde (lecture de three.js, création du contexte, compilation) dans sa propre tâche : la page reste réactive
  await ceder();
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, stencil: true, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  renderer.outputColorSpace = LinearSRGBColorSpace;
  // Relire les journaux de compilation attend la carte graphique (première image bloquée) : en développement seulement
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.setClearColor(NUIT, 1);

  const navigateur = navigator as Navigator & { deviceMemory?: number };
  const modeste = (navigator.hardwareConcurrency ?? 8) <= 4 || (navigateur.deviceMemory ?? 8) <= 2;
  const grandEcran = window.matchMedia("(min-width: 1024px)");
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, modeste ? 1 : 1.5));
  await ceder();

  const scene = new Scene();
  const camera = new PerspectiveCamera(CHAMP, 1, 0.05, 150);
  camera.position.set(0, 0, RECUL);

  // Valeurs partagées par les shaders
  const temps = { value: 0 };
  const phase = { value: 0 }; // temps multiplié par la vitesse, cumulé : accélérer ne fait pas sauter les particules
  const eveil = { value: 0 }; // 0 au repos (comme le portail fixe), 1 une fois éveillé
  const passage = { value: 0 }; // angle de l'éclat qui parcourt l'anneau
  const eclat = { value: 0 };
  const pixel = { value: 1 }; // hauteur du canvas en pixels / (2 tan(champ / 2)), pour la taille des points
  const echelle = { value: 1 }; // rayon du portail dans le monde
  const revele = { value: 0 }; // rayon de la grille allumée autour du portail
  const centreSol = { value: new Vector3() };

  const portail = new Group();
  const anneau = new Group(); // tourne lentement ; les lettres restent droites
  portail.add(anneau);
  scene.add(portail);
  const couleurs = RANGS_PAR_DEFAUT.map((rang) => new Color(rang.code_hexa ?? "#56D8FF"));

  // L'anneau : six segments aux couleurs des rangs, E en haut, puis dans le sens des aiguilles d'une montre
  couleurs.forEach((couleur, i) => {
    const debut = Math.PI / 2 - i * SEGMENT - (SEGMENT - ECART) / 2;
    const segment = new Mesh(
      new TorusGeometry(1, 0.03, 10, 40, SEGMENT - ECART),
      new ShaderMaterial({
        uniforms: { uCouleur: { value: couleur }, uDebut: { value: debut }, uPassage: passage, uEclat: eclat, uEveil: eveil },
        vertexShader: /* glsl */ `
          uniform float uDebut;
          varying vec3 vNormale;
          varying vec3 vVue;
          varying float vAngle;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormale = normalize(normalMatrix * normal);
            vVue = normalize(-mv.xyz);
            vAngle = atan(position.y, position.x) + uDebut;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uCouleur;
          uniform float uPassage;
          uniform float uEclat;
          uniform float uEveil;
          varying vec3 vNormale;
          varying vec3 vVue;
          varying float vAngle;
          void main() {
            float bord = pow(1.0 - abs(dot(normalize(vNormale), normalize(vVue))), 1.5);
            float ecart = abs(atan(sin(uPassage - vAngle), cos(uPassage - vAngle)));
            float lumiere = 0.85 + 0.35 * uEveil + 1.3 * uEclat * exp(-ecart * ecart * 10.0);
            gl_FragColor = vec4(mix(uCouleur * 1.6, vec3(1.0), 0.2 + 0.4 * bord) * lumiere, 1.0);
          }`,
      }),
    );
    segment.rotation.z = debut;
    anneau.add(segment);
  });

  // Le halo de l'anneau, teinté par le rang du segment le plus proche : une lueur sans post-traitement
  const halo = new Mesh(
    new PlaneGeometry(3.6, 3.6),
    new ShaderMaterial({
      uniforms: { uCouleurs: { value: couleurs }, uPassage: passage, uEclat: eclat, uEveil: eveil, uTemps: temps },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vP;
        void main() {
          vP = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uCouleurs[6];
        uniform float uPassage;
        uniform float uEclat;
        uniform float uEveil;
        uniform float uTemps;
        varying vec2 vP;
        void main() {
          float r = length(vP);
          float a = atan(vP.y, vP.x);
          // Position sur l'anneau en segments (0 = E en haut) : fondu entre deux rangs voisins, sans frontière nette
          float s = mod((1.5707963 - a) / 1.0471976, 6.0);
          int i0 = int(floor(s));
          vec3 rang = mix(uCouleurs[i0], uCouleurs[int(mod(float(i0) + 1.0, 6.0))], smoothstep(0.2, 0.8, fract(s)));
          vec3 teinte = mix(rang * 1.6, vec3(0.337, 0.847, 1.0), 0.5);
          float proche = exp(-pow((r - 1.0) / 0.05, 2.0)) * 0.5;
          float loin = exp(-pow((r - 1.0) / 0.35, 2.0)) * 0.28;
          float ecart = abs(atan(sin(uPassage - a), cos(uPassage - a)));
          // Respiration lente (4,8 s), sans clignotement
          float lumiere = (0.55 + 0.45 * uEveil) * (0.92 + 0.08 * sin(uTemps * 1.3)) + uEclat * exp(-ecart * ecart * 6.0);
          gl_FragColor = vec4(teinte * (proche + loin) * lumiere, 1.0);
        }`,
    }),
  );
  halo.position.z = -0.01;
  anneau.add(halo);

  // Les lettres des rangs, gravées à l'extérieur de l'anneau : elles s'allument au passage de l'éclat
  const famille = getComputedStyle(document.body).getPropertyValue("--font-tektur").trim();
  const police = `800 92px ${famille ? `${famille}, ` : ""}sans-serif`;
  const allumes = RANGS_PAR_DEFAUT.map(() => ({ value: 0 }));
  const textures: CanvasTexture[] = [];
  const lettres = RANGS_PAR_DEFAUT.map((rang, i) => {
    const toile = document.createElement("canvas");
    toile.width = toile.height = 128;
    const texture = new CanvasTexture(toile);
    const dessiner = () => {
      const ctx = toile.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, 128, 128);
      ctx.font = police;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff";
      ctx.fillText(rang.rank, 64, 68);
      texture.needsUpdate = true;
    };
    dessiner();
    // Redessinée avec Tektur dès que la police est prête
    document.fonts?.load(police).then(dessiner, () => undefined);
    textures.push(texture);
    const lettre = new Mesh(
      new PlaneGeometry(0.22, 0.22),
      new ShaderMaterial({
        uniforms: { uTexture: { value: texture }, uCouleur: { value: couleurs[i] }, uAllume: allumes[i] },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: SOMMET_UV,
        fragmentShader: /* glsl */ `
          uniform sampler2D uTexture;
          uniform vec3 uCouleur;
          uniform float uAllume;
          varying vec2 vUv;
          void main() {
            float a = texture2D(uTexture, vUv).a;
            vec3 c = mix(uCouleur * 1.5, vec3(1.0), 0.3 + 0.3 * uAllume);
            gl_FragColor = vec4(c * a * (0.15 + 0.85 * uAllume), 1.0);
          }`,
      }),
    );
    const angle = Math.PI / 2 - i * SEGMENT;
    lettre.position.set(Math.cos(angle) * 1.22, Math.sin(angle) * 1.22, 0.02);
    anneau.add(lettre);
    return lettre;
  });

  // Le tunnel : vu de l'extérieur, il n'apparaît que dans l'ouverture de l'anneau (pochoir)
  const pochoir = new Mesh(
    new CircleGeometry(0.97, 64),
    new MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: AlwaysStencilFunc,
      stencilZPass: ReplaceStencilOp,
    }),
  );
  pochoir.renderOrder = -2;
  portail.add(pochoir);

  const geometrieTunnel = new CylinderGeometry(0.96, 0.96, PROFONDEUR, 64, 1, true);
  geometrieTunnel.rotateX(Math.PI / 2);
  geometrieTunnel.translate(0, 0, -PROFONDEUR / 2);
  const materiauTunnel = new ShaderMaterial({
    uniforms: { uPhase: phase, uEveil: eveil },
    side: BackSide,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: EqualStencilFunc,
    vertexShader: /* glsl */ `
      varying float vProfondeur;
      varying vec2 vPlan;
      void main() {
        vProfondeur = -position.z;
        vPlan = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uPhase;
      uniform float uEveil;
      varying float vProfondeur;
      varying vec2 vPlan;
      void main() {
        // Angle calculé par pixel : interpolé entre sommets, il sauterait de pi à -pi sur la bande de gauche (fines lignes parasites)
        float angle = atan(vPlan.y, vPlan.x);
        // Des anneaux de lumière qui viennent vers la caméra, et une spirale qui tourne
        float anneaux = pow(smoothstep(0.7, 1.0, fract(vProfondeur * 0.55 + uPhase * 0.9)), 3.0);
        float spirale = pow(0.5 + 0.5 * sin(angle * 10.0 + vProfondeur * 1.1 + uPhase * 1.2), 10.0);
        float fond = 1.0 - smoothstep(2.0, ${PROFONDEUR.toFixed(1)}, vProfondeur);
        vec3 teinte = mix(vec3(0.337, 0.847, 1.0), vec3(0.16, 0.22, 0.85), clamp(vProfondeur / 14.0, 0.0, 1.0));
        vec3 c = vec3(0.024, 0.043, 0.149) + teinte * (anneaux * 0.85 + spirale * 0.3 + 0.05) * fond * (0.45 + 0.55 * uEveil);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const tunnel = new Mesh(geometrieTunnel, materiauTunnel);
  tunnel.renderOrder = -1;
  portail.add(tunnel);

  // La lumière au bout du tunnel
  const materiauCoeur = new ShaderMaterial({
    uniforms: { uEveil: eveil },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: EqualStencilFunc,
    vertexShader: SOMMET_UV,
    fragmentShader: /* glsl */ `
      uniform float uEveil;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        vec3 c = vec3(0.337, 0.847, 1.0) * exp(-d * d * 5.0) * 0.6 + vec3(1.0) * exp(-d * d * 40.0);
        gl_FragColor = vec4(c * (0.6 + 0.4 * uEveil), 1.0);
      }`,
  });
  const coeur = new Mesh(new PlaneGeometry(1.6, 1.6), materiauCoeur);
  coeur.position.z = -PROFONDEUR * 0.6;
  portail.add(coeur);

  // Le tourbillon : des particules aspirées en spirale vers le tunnel. Leur trajet est calculé dans le shader
  const nombreTourbillon = grandEcran.matches && !modeste ? 2600 : 1300;
  const geometrieTourbillon = new BufferGeometry();
  const attributsTourbillon = { aGraine: new Float32Array(nombreTourbillon), aRayon: new Float32Array(nombreTourbillon), aAngle: new Float32Array(nombreTourbillon), aVitesse: new Float32Array(nombreTourbillon), aTaille: new Float32Array(nombreTourbillon) };
  for (let i = 0; i < nombreTourbillon; i++) {
    attributsTourbillon.aGraine[i] = Math.random();
    attributsTourbillon.aRayon[i] = 1.15 + Math.pow(Math.random(), 1.6) * 2.4;
    attributsTourbillon.aAngle[i] = Math.random() * Math.PI * 2;
    attributsTourbillon.aVitesse[i] = 0.06 + Math.random() * 0.1;
    attributsTourbillon.aTaille[i] = 0.018 + Math.random() * 0.04;
  }
  geometrieTourbillon.setAttribute("position", new BufferAttribute(new Float32Array(nombreTourbillon * 3), 3));
  for (const [nom, valeurs] of Object.entries(attributsTourbillon)) geometrieTourbillon.setAttribute(nom, new BufferAttribute(valeurs, 1));
  const tourbillon = new Points(
    geometrieTourbillon,
    new ShaderMaterial({
      uniforms: { uPhase: phase, uPixel: pixel, uEchelle: echelle, uEveil: eveil },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uPhase;
        uniform float uPixel;
        uniform float uEchelle;
        uniform float uEveil;
        attribute float aGraine;
        attribute float aRayon;
        attribute float aAngle;
        attribute float aVitesse;
        attribute float aTaille;
        varying float vAlpha;
        varying float vOr;
        void main() {
          float t = fract(aGraine + uPhase * aVitesse);
          float r = mix(aRayon, 0.12, pow(t, 1.5));
          float a = aAngle - t * 4.5;
          float z = 0.35 * (1.0 - t) - pow(t, 4.0) * 7.0;
          vec4 mv = modelViewMatrix * vec4(cos(a) * r, sin(a) * r, z, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(aTaille * uEchelle * uPixel / -mv.z, 9.0);
          vAlpha = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.82, 1.0, t)) * uEveil;
          vOr = step(0.86, aGraine);
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        varying float vOr;
        void main() {
          float a = (1.0 - smoothstep(0.0, 0.5, length(gl_PointCoord - 0.5))) * vAlpha;
          gl_FragColor = vec4(mix(vec3(0.337, 0.847, 1.0), vec3(0.941, 0.902, 0.549), vOr) * a, 1.0);
        }`,
    }),
  );
  tourbillon.frustumCulled = false; // positions calculées dans le shader
  portail.add(tourbillon);

  // Les étoiles : la caméra les traverse pendant la plongée
  const nombreEtoiles = grandEcran.matches && !modeste ? 1500 : 800;
  const positionsEtoiles = new Float32Array(nombreEtoiles * 3);
  const phasesEtoiles = new Float32Array(nombreEtoiles);
  const taillesEtoiles = new Float32Array(nombreEtoiles);
  for (let i = 0; i < nombreEtoiles; i++) {
    positionsEtoiles.set([(Math.random() * 2 - 1) * 32, (Math.random() * 2 - 1) * 20, 4 - Math.random() * 80], i * 3);
    phasesEtoiles[i] = Math.random();
    taillesEtoiles[i] = 0.05 + Math.random() * 0.09;
  }
  const geometrieEtoiles = new BufferGeometry();
  geometrieEtoiles.setAttribute("position", new BufferAttribute(positionsEtoiles, 3));
  geometrieEtoiles.setAttribute("aPhase", new BufferAttribute(phasesEtoiles, 1));
  geometrieEtoiles.setAttribute("aTaille", new BufferAttribute(taillesEtoiles, 1));
  const etoiles = new Points(
    geometrieEtoiles,
    new ShaderMaterial({
      uniforms: { uTemps: temps, uPixel: pixel },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTemps;
        uniform float uPixel;
        attribute float aPhase;
        attribute float aTaille;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aTaille * uPixel / -mv.z, 1.0, 6.0);
          // Scintillement lent : périodes de 4 à 13 secondes
          vAlpha = 0.5 + 0.5 * sin(uTemps * (0.5 + aPhase) + aPhase * 37.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          float a = (1.0 - smoothstep(0.1, 0.5, length(gl_PointCoord - 0.5))) * (0.35 + 0.65 * vAlpha);
          gl_FragColor = vec4(vec3(0.886, 0.969, 1.0) * a, 1.0);
        }`,
    }),
  );
  scene.add(etoiles);

  // La grille du Système, au sol : elle s'allume depuis le portail
  const sol = new Mesh(
    new PlaneGeometry(90, 90),
    new ShaderMaterial({
      uniforms: { uRevele: revele, uCentre: centreSol },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec3 vMonde;
        void main() {
          vec4 monde = modelMatrix * vec4(position, 1.0);
          vMonde = monde.xyz;
          gl_Position = projectionMatrix * viewMatrix * monde;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uRevele;
        uniform vec3 uCentre;
        varying vec3 vMonde;
        void main() {
          vec2 p = vMonde.xz;
          vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
          float ligne = 1.0 - min(min(g.x, g.y), 1.0);
          float d = distance(vMonde.xz, uCentre.xz);
          float allume = 1.0 - smoothstep(uRevele - 4.0, uRevele, d);
          gl_FragColor = vec4(vec3(0.337, 0.847, 1.0) * ligne * exp(-d * 0.08) * allume * 0.4, 1.0);
        }`,
    }),
  );
  sol.rotation.x = -Math.PI / 2;
  scene.add(sol);

  // Place le portail comme le portail fixe : centre et diamètre calculés sur la taille du canvas, avec les mêmes règles qu'en CSS
  const disposer = () => {
    const largeur = canvas.clientWidth;
    const hauteur = canvas.clientHeight;
    if (!largeur || !hauteur) return;
    renderer.setSize(largeur, hauteur, false);
    camera.aspect = largeur / hauteur;
    camera.updateProjectionMatrix();
    const grand = grandEcran.matches;
    const fx = grand ? 0.74 : 0.5;
    const fy = grand ? 0.52 : 0.3;
    const diametre = grand ? Math.min(0.36 * largeur, 0.6 * hauteur) : Math.min(0.72 * largeur, 0.4 * hauteur);
    const tangente = Math.tan((CHAMP * Math.PI) / 360);
    const parPixel = (2 * RECUL * tangente) / hauteur; // unités du monde par pixel, dans le plan du portail
    const rayon = (diametre / 2) * parPixel;
    portail.position.set((fx - 0.5) * largeur * parPixel, (0.5 - fy) * hauteur * parPixel, 0);
    portail.scale.setScalar(rayon);
    echelle.value = rayon;
    pixel.value = (renderer.getPixelRatio() * hauteur) / (2 * tangente);
    sol.position.set(portail.position.x, portail.position.y - rayon * 1.7, 0);
    centreSol.value.copy(sol.position);
  };

  // Entrées : défilement, souris, inclinaison du téléphone
  let defilement = 0;
  let defilementLisse = 0;
  const cible = { x: 0, y: 0 };
  const inclinaison = { x: 0, y: 0 };
  const lireDefilement = () => {
    const boite = zone.getBoundingClientRect();
    defilement = borne(-boite.top / Math.max(1, boite.height - window.innerHeight));
  };

  let detruit = false;
  let enPause = false;
  let aLEcran = true;
  let ongletVisible = !document.hidden;
  let idImage = 0;
  let derniere = 0;
  let plongeeDepuis = -1;

  const mettreAJour = (dt: number, maintenant: number) => {
    if (!enPause) {
      temps.value += dt;
      phase.value += dt * (1 + defilementLisse * 2.5 + (plongeeDepuis >= 0 ? 6 : 0));
    }
    const t = temps.value;
    defilementLisse = lisser(defilementLisse, defilement, 6, dt);
    const p = defilementLisse;
    const plongee = plongeeDepuis >= 0 ? borne((maintenant - plongeeDepuis) / 300) : 0;
    const k = plongee * plongee;

    // L'éveil : le tourbillon apparaît, la grille s'allume depuis le portail, un éclat fait le tour de l'anneau et allume les rangs
    eveil.value = transition(0, 1.4, t);
    revele.value = 50 * transition(0.3, 1.8, t);
    if (t < 0.6) {
      eclat.value = 0;
    } else if (t < 1.8) {
      passage.value = Math.PI / 2 - ((t - 0.6) / 1.2) * Math.PI * 2;
      eclat.value = 1;
    } else {
      // Ensuite, un éclat plus discret toutes les 9 secondes
      const cycle = (t - 1.8) % 9;
      passage.value = Math.PI / 2 - (cycle / 2.4) * Math.PI * 2;
      eclat.value = cycle < 2.4 ? 0.45 * Math.sin((Math.PI * cycle) / 2.4) : 0;
    }
    allumes.forEach((allume, i) => {
      allume.value = lisser(allume.value, t >= 0.6 + (1.2 * (i + 0.5)) / 6 ? 1 : 0, 10, dt);
    });

    // La plongée : au défilement, la caméra se recentre sur le portail, le traverse et entre dans le tunnel
    const recentre = Math.min(1, transition(0, 0.5, p) + k);
    camera.position.set(
      portail.position.x * recentre,
      portail.position.y * recentre,
      RECUL - transition(0, 1, p) * (RECUL + 9) - k * (RECUL + 6),
    );
    if (k > 0) {
      camera.fov = CHAMP + 24 * k;
      camera.updateProjectionMatrix();
    }

    // Le portail se tourne vers la souris ou suit l'inclinaison, puis se remet face à la caméra pendant la plongée
    if (!enPause) {
      inclinaison.x = lisser(inclinaison.x, cible.x, 3, dt);
      inclinaison.y = lisser(inclinaison.y, cible.y, 3, dt);
    }
    const attenue = 1 - transition(0.05, 0.4, p);
    portail.rotation.set(inclinaison.y * 0.16 * attenue, inclinaison.x * 0.24 * attenue, 0);
    anneau.rotation.z = -t * 0.025;
    for (const lettre of lettres) lettre.rotation.z = -anneau.rotation.z;

    // Une fois la caméra dans le tunnel, le pochoir est derrière elle : le tunnel s'affiche partout
    const fonction = camera.position.z < portail.scale.x * 0.1 ? AlwaysStencilFunc : EqualStencilFunc;
    materiauTunnel.stencilFunc = fonction;
    materiauCoeur.stencilFunc = fonction;

    // À la fin du haut de page, la scène se fond dans la nuit de la page
    canvas.style.opacity = String(1 - transition(0.82, 1, p));
  };

  // Qualité : si les images sont trop lentes, moins de pixels et de particules, puis le portail fixe
  let images = 0;
  let cumul = 0;
  let palier = 0;
  const abandonner = () => {
    if (detruit || palier === 3) return;
    palier = 3;
    surAbandon();
  };
  const mesurer = (dt: number) => {
    if (enPause || palier >= 2) return;
    images += 1;
    if (images <= 20) return; // compilation des shaders et premières images
    cumul += dt;
    if (images < 80) return;
    const moyenne = cumul / 60;
    images = 0;
    cumul = 0;
    if (moyenne <= 0.026) {
      palier = 2; // assez fluide : on ne mesure plus
    } else if (palier === 0) {
      palier = 1;
      renderer.setPixelRatio(1);
      disposer();
      tourbillon.geometry.setDrawRange(0, Math.floor(nombreTourbillon / 2));
      etoiles.geometry.setDrawRange(0, Math.floor(nombreEtoiles / 2));
    } else {
      abandonner();
    }
  };

  const continuer = () =>
    !detruit && aLEcran && ongletVisible && (!enPause || plongeeDepuis >= 0 || Math.abs(defilement - defilementLisse) > 0.0005);

  const image = (maintenant: number) => {
    idImage = 0;
    const dt = derniere ? Math.min(0.05, (maintenant - derniere) / 1000) : 1 / 60;
    derniere = maintenant;
    mettreAJour(dt, maintenant);
    renderer.render(scene, camera);
    mesurer(dt);
    if (continuer()) idImage = requestAnimationFrame(image);
  };

  /** Relance la boucle si elle doit tourner ; « forcer » dessine au moins une image (première image, nouvelle taille). */
  const demander = (forcer = false) => {
    if (detruit || idImage || !(forcer || continuer())) return;
    derniere = 0;
    idImage = requestAnimationFrame(image);
  };

  const surDefilement = () => {
    lireDefilement();
    demander();
  };
  const surSouris = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || enPause) return;
    cible.x = (e.clientX / window.innerWidth) * 2 - 1;
    cible.y = (e.clientY / window.innerHeight) * 2 - 1;
    demander();
  };
  // Inclinaison sans demande d'autorisation, donc pas sur iPhone : le portail y reste face à l'écran
  let reference: { beta: number; gamma: number } | null = null;
  const surInclinaison = (e: DeviceOrientationEvent) => {
    if (enPause || e.beta === null || e.gamma === null) return;
    reference ??= { beta: e.beta, gamma: e.gamma };
    cible.x = borne((e.gamma - reference.gamma) / 20, -1, 1);
    cible.y = borne((e.beta - reference.beta) / 20, -1, 1);
    demander();
  };
  const inclinaisonLibre =
    window.matchMedia("(pointer: coarse)").matches &&
    typeof DeviceOrientationEvent !== "undefined" &&
    typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission !== "function";
  const surVisibilite = () => {
    ongletVisible = !document.hidden;
    demander();
  };
  const surPerte = (e: Event) => {
    e.preventDefault();
    abandonner();
  };

  const observateurEcran = new IntersectionObserver(([entree]) => {
    aLEcran = entree.isIntersecting;
    demander();
  });
  const observateurTaille = new ResizeObserver(() => {
    reference = null;
    disposer();
    demander(true);
  });

  const detruire = () => {
    if (detruit) return;
    detruit = true;
    cancelAnimationFrame(idImage);
    window.removeEventListener("scroll", surDefilement);
    window.removeEventListener("pointermove", surSouris);
    window.removeEventListener("deviceorientation", surInclinaison);
    document.removeEventListener("visibilitychange", surVisibilite);
    canvas.removeEventListener("webglcontextlost", surPerte);
    observateurEcran.disconnect();
    observateurTaille.disconnect();
    scene.traverse((objet) => {
      const { geometry, material } = objet as Mesh;
      geometry?.dispose();
      const materiaux: Material[] = Array.isArray(material) ? material : material ? [material] : [];
      materiaux.forEach((materiau) => materiau.dispose());
    });
    textures.forEach((texture) => texture.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  };

  // Shaders compilés avant la première image, hors du fil principal quand le navigateur le permet (KHR_parallel_shader_compile) :
  // sinon la première image bloque la page plus d'une seconde sur un téléphone moyen
  disposer();
  await ceder();
  try {
    await renderer.compileAsync(scene, camera);
  } catch {
    detruire();
    return null;
  }

  window.addEventListener("scroll", surDefilement, { passive: true });
  window.addEventListener("pointermove", surSouris, { passive: true });
  if (inclinaisonLibre) window.addEventListener("deviceorientation", surInclinaison);
  document.addEventListener("visibilitychange", surVisibilite);
  canvas.addEventListener("webglcontextlost", surPerte);
  observateurEcran.observe(zone);
  observateurTaille.observe(canvas);

  lireDefilement();
  defilementLisse = defilement;
  demander(true);

  return {
    mettreEnPause(pause) {
      enPause = pause;
      demander();
    },
    plonger() {
      if (detruit || enPause) return false;
      plongeeDepuis = performance.now();
      demander(true);
      return true;
    },
    detruire,
  };
}
