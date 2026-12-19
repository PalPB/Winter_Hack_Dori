import * as THREE from 'three';
import type { ChapterAPI, ChapterId, InputState } from '../types';
import { FestivalCrowd, type CrowdNpcSpec } from './festivalCrowd';
import {
  addFestivalParticles,
  addGoldenBirdMoment,
  addGoldenThreadAndFeather,
  addLanternGarland,
  addMarigoldToran,
  addMoralChoiceNPC,
  addQuietMomentSpot,
  addRangoli,
  type AnimatedDecor,
} from './festivalDecor';

export interface ChapterEnhancement {
  crowd: FestivalCrowd;
  update: (dt: number, elapsed: number, glowBoost?: number, input?: InputState) => void;
  dispose: () => void;
}

function addKindnessSideQuest(
  api: ChapterAPI,
  id: string,
  pos: THREE.Vector3,
  label: string,
  speaker: string,
  thanksLine: string,
  toastLabel: string,
): void {
  let done = false;
  api.registerInteractable({
    id,
    label,
    position: pos.clone().add(new THREE.Vector3(0, 0.4, 0)),
    radius: 2.4,
    active: true,
    onInteract: () => {
      if (done) {
        api.showDialogue([{ speaker, text: 'Thank you again for your kindness, beta!' }]);
        return;
      }
      done = true;
      api.addHelpComboScore(65, toastLabel);
      api.audio.playSfx('collect');
      api.spawnBurst(pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffd166, 12);
      api.showDialogue([{ speaker, text: thanksLine }]);
    },
  });
}

export function attachChapterEnhancements(api: ChapterAPI, chapterId: ChapterId): ChapterEnhancement {
  const crowd = new FestivalCrowd(api);
  const decors: AnimatedDecor[] = [];

  if (chapterId === 'ch1_ahmedabad') {
    // Warm orange, pink & turquoise lantern garlands across Pol lanes & rooftops
    decors.push(
      addLanternGarland(api, new THREE.Vector3(-4.6, 4.7, 10.5), new THREE.Vector3(4.6, 4.7, 10.5), 7, [0xf0932b, 0xe84393, 0x1e847f, 0xffd166]),
      addLanternGarland(api, new THREE.Vector3(-4.6, 4.7, -0.8), new THREE.Vector3(4.6, 4.7, -0.8), 7, [0xffd166, 0xe84393, 0x1e847f, 0xf0932b]),
      addLanternGarland(api, new THREE.Vector3(-9.0, 5.8, 8.2), new THREE.Vector3(-9.0, 5.8, -2.5), 6, [0xf0932b, 0xffd166, 0xe84393]),
      addLanternGarland(api, new THREE.Vector3(9.0, 5.8, 8.2), new THREE.Vector3(9.0, 5.8, -2.5), 6, [0x1e847f, 0xffd166, 0xf0932b]),
    );
    addMarigoldToran(api, new THREE.Vector3(0, 3.25, 14.9), 2.8, 0);
    addMarigoldToran(api, new THREE.Vector3(-4.7, 2.5, 4.5), 1.9, Math.PI / 2);
    addMarigoldToran(api, new THREE.Vector3(4.7, 2.5, 4.5), 1.9, -Math.PI / 2);
    addRangoli(api, 0, 10.4, 1.15, [0xf0932b, 0xe84393, 0x1e847f]);
    addRangoli(api, -3.2, 2.0, 0.9, [0xffd166, 0x1e847f, 0xe84393]);
    decors.push(addFestivalParticles(api, 'petals', new THREE.Vector3(0, 2, 0), 16, 26));

    // Elder's Khaat (Charpai) in the Pol courtyard for storytelling
    const khaat = api.assets.cloneCharpai();
    khaat.position.set(-3.4, 0, 9.2);
    khaat.rotation.y = 0.2;
    api.root.add(khaat);

    // 30 Living Crowd NPCs across Pol street, Chabutro, Food Stall, Kite Shop & Rooftops!
    const specs: CrowdNpcSpec[] = [
      // Rooftop families flying kites & cheering "Kai po che!" / "Lapet!"
      { x: -11.4, y: 4.2, z: 6.2, rotY: 0.4, behavior: 'cheering', kurta: 0xf0932b, accent: 0x1e847f, scarf: 0xffd166, prop: 'firki', chatter: ['Kai po che!', 'Lapet! Reel it in!'] },
      { x: -6.8, y: 4.2, z: 2.8, rotY: -0.5, behavior: 'cheering', kurta: 0xe84393, accent: 0xffd166, scarf: 0x1e847f, prop: 'firki', chatter: ['Kai po che!', 'Look how high ours is!'] },
      { x: -10.5, y: 4.2, z: -5.4, rotY: 0.8, behavior: 'clapping', kurta: 0x1e847f, accent: 0xf0932b, chatter: ['Aavjo! Happy Uttarayan!', 'Kai po che!'] },
      { x: 7.4, y: 4.2, z: 5.8, rotY: -0.9, behavior: 'cheering', kurta: 0xf6b93b, accent: 0xc44536, prop: 'firki', chatter: ['Lapet! Lapet!', 'Watch that green patang!'] },
      { x: 10.6, y: 4.2, z: 4.4, rotY: -1.2, behavior: 'eating', kurta: 0x9b59b6, accent: 0xffd166, prop: 'plate', chatter: ['Beta, have some chikki!', 'Jalebi tastes best on the terrace!'] },
      { x: 8.4, y: 4.2, z: -5.8, rotY: -0.7, behavior: 'cheering', kurta: 0x2980b9, accent: 0xf0932b, prop: 'firki', chatter: ['Kai po che!', 'What a breeze today!'] },
      { x: 10.2, y: 4.2, z: -8.2, rotY: -0.4, behavior: 'talking', kurta: 0xd63031, accent: 0xffd166, chatter: ['Every rooftop in Old Ahmedabad is glowing!'] },
      { x: 4.1, y: 4.2, z: 4.5, rotY: -Math.PI / 2, behavior: 'cheering', kurta: 0xe84393, accent: 0xffffff, chatter: ['Kai po che from the balcony!'] },
      { x: -1.8, y: 5.4, z: -14.2, rotY: 0, behavior: 'cheering', kurta: 0xf0932b, accent: 0x1e847f, prop: 'firki', chatter: ['Can you see the whole Pol from up here?'] },
      { x: 2.2, y: 5.4, z: -14.4, rotY: -0.2, behavior: 'clapping', kurta: 0x2ecc71, accent: 0xffd166, chatter: ['Kai po che!'] },
      // People feeding birds at the Chabutro
      { x: -1.8, z: 1.5, rotY: 1.2, behavior: 'talking', kurta: 0xecf0f1, accent: 0x1e847f, scarf: 0xf0932b, chatter: ['Come little sparrows, fresh grain for you!'] },
      { x: 1.8, z: 2.4, rotY: -1.1, behavior: 'eating', kurta: 0xd98a36, accent: 0x8b4513, prop: 'plate', chatter: ['We feed the birds at the chabutro every morning.'] },
      { x: 0.4, z: -0.9, rotY: 2.8, behavior: 'talking', kurta: 0x1e847f, accent: 0xffd166, chatter: ['Keep the sky safe for our birds, beta!'] },
      // Undhiyu, jalebi, chikki & sugarcane stalls + eating neighbours
      { x: -3.8, z: -9.6, rotY: 0.4, behavior: 'eating', kurta: 0xe84393, accent: 0xffd166, prop: 'plate', chatter: ['Beta, have some hot undhiyu and jalebi!'] },
      { x: -1.1, z: -9.8, rotY: -0.5, behavior: 'eating', kurta: 0x2980b9, accent: 0xf6b93b, prop: 'plate', chatter: ['Sweet til-gud and sugarcane — winter perfection!'] },
      { x: -4.2, z: -11.0, rotY: 0.9, behavior: 'vendor', kurta: 0xf0932b, accent: 0xc44536, chatter: ['Fresh chikki! Crisp jalebi! Come taste!'] },
      { x: 2.6, z: 6.1, rotY: -1.4, behavior: 'vendor', kurta: 0x1e847f, accent: 0xffd166, prop: 'firki', chatter: ['Cotton dori! Bright patang! Best firki in the Pol!'] },
      // Kids chasing each other & tugging firki spools
      { x: 1.4, z: 7.4, behavior: 'chasing', height: 0.76, kurta: 0x3498db, accent: 0xffd166, prop: 'firki', chaseRadius: 1.35, chatter: ['Catch the stray kite!', 'Lapet!'] },
      { x: 2.4, z: 7.8, behavior: 'chasing', height: 0.74, kurta: 0xe84393, accent: 0x2ecc71, chaseRadius: 1.1, chatter: ['Wait for me!'] },
      { x: -2.2, z: -5.8, behavior: 'chasing', height: 0.75, kurta: 0xf0932b, accent: 0x1e847f, prop: 'firki', chaseRadius: 1.2, chatter: ['Kai po che!'] },
      // Elder on khaat telling stories to seated children
      { x: -3.4, y: 0.25, z: 9.2, rotY: 0.5, behavior: 'storyteller', kurta: 0xf5e6c8, accent: 0x8b4513, hair: 0xd8d8dc, turban: 0xf0932b, chatter: ['Sit close, children — let me tell you about Uttarayan!'] },
      { x: -2.3, z: 8.6, rotY: -2.2, behavior: 'listening', height: 0.74, kurta: 0xe74c3c, accent: 0xffd166, chatter: ['Tell us more, Dada!'] },
      { x: -2.8, z: 8.0, rotY: -2.7, behavior: 'listening', height: 0.72, kurta: 0x1e847f, accent: 0xffffff, chatter: ['Whoa!'] },
      // Mothers drawing rangoli
      { x: -3.1, z: 2.8, rotY: 0.2, behavior: 'rangoli', kurta: 0xe84393, accent: 0xffd166, scarf: 0xf0932b, chatter: ['A bright rangoli welcomes good luck!'] },
      { x: 1.2, z: 10.4, rotY: -1.4, behavior: 'rangoli', kurta: 0x27ae60, accent: 0xffd166, scarf: 0xe84393, chatter: ['Look at these marigold colours!'] },
      // Talking, laughing, drumming neighbours
      { x: -3.6, z: -1.2, rotY: 1.1, behavior: 'talking', kurta: 0xc44536, accent: 0xffd166, chatter: ['Kem cho! What a sunny winter morning!'] },
      { x: -2.6, z: -1.4, rotY: -1.2, behavior: 'clapping', kurta: 0xf6b93b, accent: 0x1e847f, chatter: ['Come cheer with us!'] },
      { x: 2.9, z: -2.4, rotY: -1.5, behavior: 'drummer', kurta: 0xf0932b, accent: 0x243b6b, prop: 'drum', chatter: ['Feel the festive dholak beat!'] },
      { x: 2.8, z: -8.6, rotY: -0.9, behavior: 'talking', kurta: 0x8e44ad, accent: 0xffd166, chatter: ['Happy Makar Sankranti!'] },
      { x: 3.6, z: -8.2, rotY: 1.8, behavior: 'eating', kurta: 0x1e847f, accent: 0xf0932b, prop: 'plate', chatter: ['Have some warm jalebi, beta!'] },
    ];
    crowd.addBatch(specs);

    // Tiny Act of Kindness side quest (combo scoring)
    addKindnessSideQuest(
      api,
      'ch1_kind_bird_feeder',
      new THREE.Vector3(-1.8, 0, 1.5),
      'Help Pour Bird Grain at Chabutro',
      'Pol Elder',
      'Bless you, beta! Look how happily the sparrows gather at the chabutro!',
      'Helped Feed Chabutro Birds',
    );

    // Moral Choice NPC (Warmth Star -> alters Ba's Letter!)
    addMoralChoiceNPC(api, {
      id: 'ch1_moral_choice',
      chapterKey: 'ch1_ahmedabad',
      label: 'Help Tangled Kite-Flyer (Choice)',
      pos: new THREE.Vector3(3.6, 0, -4.8),
      rotY: -1.2,
      speaker: 'Young Neighbour (Riya)',
      promptText: 'Oh! My kite string tangled around my wrist right when a big kite battle started! Will you pause to untangle me, or cheer on the kite fight?',
      palette: { kurta: 0xe84393, vest: 0xffd166, scarf: 0x1e847f },
      options: [
        {
          label: '★ Pause and gently untangle her kite string',
          choice: 'kind',
          response: [{ speaker: 'Riya', text: 'Thank you so much! You didn’t even hesitate — my wrist is safe and we can fly together!' }],
        },
        {
          label: 'Point her to the kite shop and watch the sky',
          choice: 'kept',
          response: [{ speaker: 'Riya', text: 'I’ll head over to Rameshbhai’s counter to loosen it — enjoy the kites!' }],
        },
      ],
    });

    // Quiet Sunset Rooftop Pause Moment (no objective, just feeling)
    addQuietMomentSpot(api, {
      id: 'ch1_quiet_rooftop',
      label: 'Pause & Watch the Pol Skyline (Quiet Moment)',
      pos: new THREE.Vector3(9.0, 4.2, -9.2),
      lookAt: new THREE.Vector3(0, 7.5, -2.0),
      camOffset: new THREE.Vector3(2.8, 2.2, 3.6),
      lines: [
        { speaker: 'Quiet Moment', text: 'For a breath, the shouts of "Kai po che!" soften into the winter breeze.' },
        { speaker: 'You', text: 'Every rooftop, every kite, every home below… it feels like the whole city is breathing together.' },
      ],
    });

    // Mysterious Golden Thread leading to Hidden Memory Feather #1 (North Haveli High Watch Terrace)
    decors.push(
      addGoldenThreadAndFeather(
        api,
        'ch1_ahmedabad',
        [
          new THREE.Vector3(5.4, 4.4, -10.0),
          new THREE.Vector3(5.2, 5.5, -12.6),
          new THREE.Vector3(1.5, 5.6, -15.2),
          new THREE.Vector3(-4.2, 5.5, -15.8),
        ],
        'Uttarayan Dawn Feather',
      ),
      addGoldenBirdMoment(api, new THREE.Vector3(0, 9.2, 1.2), 7.5),
    );
  } else if (chapterId === 'ch2_punjab') {
    // === CHAPTER 2: WARM GLOWING FESTIVE LANTERNS STRUNG ACROSS COURTYARDS & ROOFTOPS! ===
    const lohriLanterns = [0xffae34, 0xff6b2b, 0xffe066, 0xe84393, 0xff9f1a];
    decors.push(
      // Courtyard canopy garlands criss-crossing above the Chaupal & bonfire
      addLanternGarland(api, new THREE.Vector3(-9.8, 4.5, -4.5), new THREE.Vector3(10.0, 4.4, -10.0), 9, lohriLanterns, 0.95),
      addLanternGarland(api, new THREE.Vector3(-9.8, 4.4, 6.2), new THREE.Vector3(10.0, 4.3, -6.5), 9, lohriLanterns, 0.95),
      addLanternGarland(api, new THREE.Vector3(-6.2, 4.9, -11.8), new THREE.Vector3(6.2, 4.9, -11.8), 7, lohriLanterns, 0.65),
      // Rooftop parapet glowing lantern lines on the Punjabi brick houses!
      addLanternGarland(api, new THREE.Vector3(-6.2, 5.55, -11.9), new THREE.Vector3(6.2, 5.55, -11.9), 8, [0xffe066, 0xffae34, 0xff6b2b], 0.32),
      addLanternGarland(api, new THREE.Vector3(-10.0, 5.05, -9.0), new THREE.Vector3(-10.0, 5.05, 0.2), 7, [0xffae34, 0xffe066, 0xe84393], 0.32),
      addLanternGarland(api, new THREE.Vector3(-10.0, 4.65, 5.0), new THREE.Vector3(-10.0, 4.65, 12.2), 6, [0xffe066, 0xff6b2b, 0xffae34], 0.3),
      addLanternGarland(api, new THREE.Vector3(10.2, 4.85, -14.0), new THREE.Vector3(10.2, 4.85, -7.0), 6, [0xffae34, 0xffe066, 0xff6b2b], 0.3),
      // Lane entrance welcome lantern arc
      addLanternGarland(api, new THREE.Vector3(-9.8, 4.1, 8.6), new THREE.Vector3(6.8, 4.1, 8.6), 8, lohriLanterns, 0.8),
    );

    addMarigoldToran(api, new THREE.Vector3(0, 3.05, -11.7), 2.6, 0);
    addMarigoldToran(api, new THREE.Vector3(-9.8, 3.0, -4.5), 2.4, Math.PI / 2);
    addMarigoldToran(api, new THREE.Vector3(10.0, 2.95, -10.5), 2.4, -Math.PI / 2);
    addRangoli(api, 0, 5.2, 1.1, [0xc44536, 0xffd166, 0xff6b2b]);
    decors.push(addFestivalParticles(api, 'fireflies', new THREE.Vector3(0, 1.5, 2), 18, 28));

    // Makki di roti, sarson da saag & rewri village stall
    const woodMat = api.assets.makeTexMaterial(api.assets.textures.carvedWood, 0x8b5a34, 0.78, 2, 1);
    const stall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 1.0), woodMat);
    stall.position.set(-7.6, 0.475, 5.2);
    stall.castShadow = true;
    api.root.add(stall);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.12, 1.6),
      new THREE.MeshStandardMaterial({ color: 0xc44536, roughness: 0.75 }),
    );
    awning.position.set(-7.6, 2.35, 5.2);
    api.root.add(awning);

    // 30 Living Crowd NPCs in Punjab village!
    const specs: CrowdNpcSpec[] = [
      // People circling the bonfire tossing popcorn, peanuts & gajak
      { x: -3.2, z: -0.4, rotY: 1.1, behavior: 'clapping', kurta: 0xf6c90e, accent: 0xc44536, turban: 0xd63031, chatter: ['Sundar mundariye ho!', 'Toss peanuts & rewri into the fire!'] },
      { x: -2.8, z: -3.8, rotY: 2.3, behavior: 'clapping', kurta: 0xe84393, accent: 0xffd166, scarf: 0x2ecc71, chatter: ['Happy Lohri, beta!', 'Come dance with us!'] },
      { x: 1.6, z: -4.6, rotY: -2.7, behavior: 'dancing', kurta: 0x2980b9, accent: 0xf6c90e, turban: 0xf0932b, chatter: ['Balle Balle!', 'Feel the warmth of the fire!'] },
      { x: 3.4, z: -2.2, rotY: -1.7, behavior: 'eating', kurta: 0xd63031, accent: 0xffd166, prop: 'plate', chatter: ['Beta, have some sweet rewri and gajak!'] },
      { x: 0.8, z: 2.2, rotY: -0.3, behavior: 'clapping', kurta: 0x27ae60, accent: 0xf6b93b, scarf: 0xe84393, chatter: ['Happy Lohri! Come clap along!'] },
      { x: -0.9, z: 2.6, rotY: 0.3, behavior: 'eating', kurta: 0xf0932b, accent: 0x243b6b, prop: 'plate', chatter: ['Warm popcorn and peanuts — take a handful!'] },
      // Makki di roti, sarson da saag & rewri stall + diners
      { x: -7.6, z: 4.3, rotY: 0, behavior: 'vendor', kurta: 0xf0932b, accent: 0xc44536, turban: 0xffd166, chatter: ['Hot makki di roti & sarson da saag! Fresh rewri!'] },
      { x: -6.2, z: 6.2, rotY: -0.6, behavior: 'eating', kurta: 0xe84393, accent: 0xffd166, prop: 'plate', chatter: ['Nothing beats sarson da saag on a winter night!'] },
      { x: -8.6, z: 6.4, rotY: 0.5, behavior: 'eating', kurta: 0x1e847f, accent: 0xf6b93b, prop: 'plate', chatter: ['Beta, have some warm makki di roti!'] },
      { x: -7.2, z: 6.9, rotY: 0.1, behavior: 'talking', kurta: 0x8e44ad, accent: 0xffd166, chatter: ['This village feels so alive tonight!'] },
      // Elders on khaat/charpai telling Dulla Bhatti stories to seated kids
      { x: 5.8, y: 0.25, z: 3.4, rotY: -1.1, behavior: 'storyteller', kurta: 0xf5e6c8, accent: 0x8b4513, hair: 0xd8d8dc, turban: 0xc44536, chatter: ['Listen children, to the brave tale of Dulla Bhatti!'] },
      { x: 4.5, z: 3.9, rotY: 1.2, behavior: 'listening', height: 0.75, kurta: 0xf0932b, accent: 0x243b6b, chatter: ['He protected everyone in the village!'] },
      { x: 4.6, z: 2.8, rotY: 1.6, behavior: 'listening', height: 0.72, kurta: 0xe84393, accent: 0xffd166, chatter: ['Sing Sundar Mundariye again, Babaji!'] },
      // Kids chasing each other in courtyard
      { x: -3.2, z: 7.4, behavior: 'chasing', height: 0.76, kurta: 0x2980b9, accent: 0xffd166, chaseRadius: 1.4, chatter: ['Catch me before the dhol starts!'] },
      { x: -2.2, z: 7.8, behavior: 'chasing', height: 0.74, kurta: 0xe84393, accent: 0x2ecc71, chaseRadius: 1.15, chatter: ['Haha, happy Lohri!'] },
      { x: 3.2, z: 7.2, behavior: 'chasing', height: 0.75, kurta: 0xf6c90e, accent: 0xc44536, chaseRadius: 1.3, chatter: ['Look at all the glowing lanterns!'] },
      // Rooftop cheering villagers overlooking the Lohri courtyard!
      { x: -2.6, y: 4.8, z: -12.6, rotY: 0, behavior: 'cheering', kurta: 0xf0932b, accent: 0xffd166, turban: 0xd63031, chatter: ['Balle Balle from the rooftop!'] },
      { x: 2.4, y: 4.8, z: -12.6, rotY: -0.2, behavior: 'clapping', kurta: 0xe84393, accent: 0x2ecc71, chatter: ['The lanterns look magical from up here!'] },
      { x: -11.2, y: 4.4, z: -4.2, rotY: Math.PI / 2, behavior: 'cheering', kurta: 0x2ecc71, accent: 0xffd166, chatter: ['Happy Lohri, everyone!'] },
      { x: 11.4, y: 4.2, z: -10.2, rotY: -Math.PI / 2, behavior: 'clapping', kurta: 0xf6c90e, accent: 0xc44536, chatter: ['Come dance around the fire!'] },
      // Courtyard talking, dancing, drumming, well & lane villagers
      { x: 4.8, z: -5.4, rotY: -1.8, behavior: 'drummer', kurta: 0xd63031, accent: 0xffd166, turban: 0xf6c90e, prop: 'drum', chatter: ['Dhol beats all night long!'] },
      { x: -5.4, z: -7.4, rotY: 0.6, behavior: 'talking', kurta: 0x1e847f, accent: 0xffd166, chatter: ['The Phulkari cloths look so bright under the lanterns!'] },
      { x: -4.2, z: -7.8, rotY: -0.9, behavior: 'talking', kurta: 0xe84393, accent: 0xf0932b, chatter: ['What a warm Lohri night!'] },
      { x: 6.4, z: -7.2, rotY: -0.7, behavior: 'dancing', kurta: 0xf6c90e, accent: 0x243b6b, chatter: ['Come join our Bhangra & Gidda circle!'] },
      { x: 7.4, z: -6.4, rotY: -1.2, behavior: 'clapping', kurta: 0xd63031, accent: 0x2ecc71, chatter: ['Shava! Shava!'] },
      { x: 5.2, z: 9.8, rotY: 0.9, behavior: 'talking', kurta: 0x27ae60, accent: 0xffd166, chatter: ['Fresh water from the village khooh!'] },
      { x: 9.4, z: 10.6, rotY: -1.1, behavior: 'eating', kurta: 0xf0932b, accent: 0x8b4513, prop: 'plate', chatter: ['Beta, try this sesame gajak!'] },
      { x: -3.2, z: 11.8, rotY: 0.4, behavior: 'talking', kurta: 0x2980b9, accent: 0xffd166, turban: 0xf0932b, chatter: ['Welcome to our Punjabi village!'] },
      { x: 3.1, z: 11.6, rotY: -0.4, behavior: 'clapping', kurta: 0xe84393, accent: 0xffd166, chatter: ['Follow the glowing lanterns to the bonfire!'] },
      { x: 0.2, z: 6.2, rotY: 0, behavior: 'rangoli', kurta: 0xc44536, accent: 0xffd166, scarf: 0x2ecc71, chatter: ['Making a warm welcome at the Chaupal!'] },
    ];
    crowd.addBatch(specs);

    // Tiny Act of Kindness side quest
    addKindnessSideQuest(
      api,
      'ch2_kind_saag_stall',
      new THREE.Vector3(-7.6, 0, 5.2),
      'Help Pass Warm Makki di Roti Plates',
      'Saag Vendor',
      'Shabaash, beta! Passing plates with a smile makes the whole courtyard warmer!',
      'Helped Serve Lohri Feast',
    );

    // Moral Choice NPC (Share last sweet rewri with a hungry child -> Warmth Star!)
    addMoralChoiceNPC(api, {
      id: 'ch2_moral_choice',
      chapterKey: 'ch2_punjab',
      label: 'Talk to Quiet Child by the Wall (Choice)',
      pos: new THREE.Vector3(-6.4, 0, -8.8),
      rotY: 0.3,
      speaker: 'Little Boy (Golu)',
      promptText: 'The rewri tray ran out right before my turn… You still have one warm sesame sweet in your pocket. Will you share your last sweet with him?',
      palette: { kurta: 0x2980b9, vest: 0xf6b93b, scarf: 0xd63031 },
      options: [
        {
          label: '★ Give him your last warm rewri sweet',
          choice: 'kind',
          response: [{ speaker: 'Golu', text: 'Really? For me?! Thank you! It tastes like sunshine!' }],
        },
        {
          label: 'Promise to fetch more from the stall later',
          choice: 'kept',
          response: [{ speaker: 'Golu', text: 'Okay! I’ll wait right here by the glowing lanterns.' }],
        },
      ],
    });

    // Quiet Sunset Pause Spot overlooking the Golden Mustard Fields
    addQuietMomentSpot(api, {
      id: 'ch2_quiet_mustard',
      label: 'Pause by the Golden Mustard Fields (Quiet Moment)',
      pos: new THREE.Vector3(9.4, 0.04, 1.8),
      lookAt: new THREE.Vector3(14.0, 2.2, 4.5),
      camOffset: new THREE.Vector3(-3.2, 2.1, 2.8),
      lines: [
        { speaker: 'Quiet Moment', text: 'A gentle winter wind ripples across the golden sarson flowers as crickets begin to sing.' },
        { speaker: 'You', text: 'Behind me, the village lanterns glow like stars. Sometimes courage is just keeping that light alive for someone else.' },
      ],
    });

    // Mysterious Golden Thread -> Hidden Memory Feather #2 (deep in the Golden Mustard Grove)
    decors.push(
      addGoldenThreadAndFeather(
        api,
        'ch2_punjab',
        [
          new THREE.Vector3(8.5, 0.45, -1.5),
          new THREE.Vector3(11.5, 0.7, -4.5),
          new THREE.Vector3(14.2, 0.65, -7.2),
          new THREE.Vector3(16.2, 0.5, -11.5),
        ],
        'Lohri Ember Feather',
      ),
      addGoldenBirdMoment(api, new THREE.Vector3(0, 7.6, -1.5), 7.2),
    );
  } else if (chapterId === 'ch3_tamilnadu') {
    // Golden yellow & fresh green lantern garlands + torans + petals & fireflies
    decors.push(
      addLanternGarland(api, new THREE.Vector3(-7.0, 3.8, -5.0), new THREE.Vector3(7.0, 3.8, -5.0), 8, [0xf6c90e, 0x2ecc71, 0xffae34, 0xfff3b0]),
      addLanternGarland(api, new THREE.Vector3(-7.0, 3.7, 3.5), new THREE.Vector3(7.0, 3.7, 3.5), 8, [0x2ecc71, 0xffd166, 0xf0932b, 0xfff3b0]),
      addFestivalParticles(api, 'petals', new THREE.Vector3(0, 2, 0), 15, 22),
      addFestivalParticles(api, 'fireflies', new THREE.Vector3(0, 1.5, 2), 16, 18),
    );
    addMarigoldToran(api, new THREE.Vector3(-11, 2.6, -3.4), 2.6, 0);
    addMarigoldToran(api, new THREE.Vector3(11, 2.6, -3.4), 2.6, 0);
    addRangoli(api, -7.4, -2.0, 1.0, [0xfffdf5, 0xf6c90e, 0x2ecc71]);
    addRangoli(api, 7.4, -2.0, 1.0, [0xfffdf5, 0xc44536, 0xf6c90e]);

    const khaat = api.assets.cloneCharpai();
    khaat.position.set(-5.6, 0, -3.2);
    khaat.rotation.y = 0.35;
    api.root.add(khaat);

    // 26 Living Crowd NPCs in Tamil Nadu Pongal village
    const specs: CrowdNpcSpec[] = [
      // Watching the Pongal pot boil over & cheering "Pongalo Pongal!"
      { x: -1.8, z: -5.6, rotY: 0.6, behavior: 'cheering', kurta: 0x2ecc71, accent: 0xf6c90e, chatter: ['Pongalo Pongal!', 'Look at the pot bubbling!'] },
      { x: 1.9, z: -5.5, rotY: -0.6, behavior: 'clapping', kurta: 0xc44536, accent: 0xffd166, chatter: ['Pongalo Pongal! May every home prosper!'] },
      { x: 0.2, z: -6.4, rotY: 0, behavior: 'cheering', kurta: 0xf6c90e, accent: 0x27ae60, chatter: ['Pongalo Pongal!'] },
      { x: 2.5, z: -3.8, rotY: -1.3, behavior: 'eating', kurta: 0x8e44ad, accent: 0xffd166, prop: 'leaf', chatter: ['Beta, taste this sweet sakkarai pongal!'] },
      // Women drawing Kolam
      { x: -7.4, z: -1.1, rotY: 0, behavior: 'rangoli', kurta: 0xc44536, accent: 0xffd166, scarf: 0x2ecc71, chatter: ['Rice-flour kolam feeds the little ants too!'] },
      { x: 7.4, z: -1.0, rotY: 0, behavior: 'rangoli', kurta: 0x27ae60, accent: 0xffd166, scarf: 0xc44536, chatter: ['Vanakkam! Happy Thai Pongal!'] },
      { x: -1.8, z: 1.8, rotY: 0.8, behavior: 'rangoli', kurta: 0xf0932b, accent: 0xfff5d6, chatter: ['Connect every pulli with patience!'] },
      // Elder on khaat telling harvest stories to kids
      { x: -5.6, y: 0.25, z: -3.2, rotY: 0.6, behavior: 'storyteller', kurta: 0xfffdf5, accent: 0xd49a2a, hair: 0xd8d8dc, chatter: ['Thank the sun, the rain, and our cattle today!'] },
      { x: -4.4, z: -2.4, rotY: -2.1, behavior: 'listening', height: 0.74, kurta: 0x2ecc71, accent: 0xffd166, chatter: ['Vanakkam, Thatha!'] },
      { x: -4.8, z: -1.6, rotY: -2.6, behavior: 'listening', height: 0.72, kurta: 0xf0932b, accent: 0xc44536, chatter: ['Tell us about the harvest!'] },
      // Admiring the decorated bullock (Mattu Pongal)
      { x: 9.2, z: 4.8, rotY: -1.5, behavior: 'clapping', kurta: 0xfffdf5, accent: 0x27ae60, chatter: ['What a handsome bullock with marigold garlands!'] },
      { x: 7.4, z: 6.4, rotY: 3.0, behavior: 'talking', kurta: 0xf6c90e, accent: 0xc44536, chatter: ['Mattu Pongal honours our gentle farm helpers!'] },
      // Eating on banana leaves, sugarcane vendors, kids chasing, musicians
      { x: -3.8, z: 3.4, rotY: 0.7, behavior: 'eating', kurta: 0x1e847f, accent: 0xffd166, prop: 'leaf', chatter: ['Sweet sugarcane and warm pongal — come share!'] },
      { x: -2.6, z: 3.8, rotY: -0.9, behavior: 'eating', kurta: 0xe84393, accent: 0xf6c90e, prop: 'leaf', chatter: ['Beta, have some fresh pongal!'] },
      { x: 4.2, z: 8.4, rotY: -0.5, behavior: 'vendor', kurta: 0xf0932b, accent: 0x27ae60, chatter: ['Fresh sweet sugarcane stalks! Golden turmeric!'] },
      { x: 2.2, z: 8.6, behavior: 'chasing', height: 0.75, kurta: 0x2ecc71, accent: 0xffd166, chaseRadius: 1.3, chatter: ['Pongalo Pongal!'] },
      { x: 3.0, z: 8.8, behavior: 'chasing', height: 0.73, kurta: 0xc44536, accent: 0xfff5d6, chaseRadius: 1.1, chatter: ['Wait for me!'] },
      { x: 5.4, z: -4.2, rotY: -1.1, behavior: 'drummer', kurta: 0xfffdf5, accent: 0xd49a2a, prop: 'drum', chatter: ['Hear the festive thavil and nadaswaram!'] },
      { x: -6.4, z: 8.6, rotY: 0.8, behavior: 'talking', kurta: 0x27ae60, accent: 0xfffdf5, chatter: ['The paddy fields are shining green today!'] },
      { x: -5.2, z: 9.0, rotY: -0.8, behavior: 'talking', kurta: 0xf6c90e, accent: 0x8e44ad, chatter: ['Gratitude makes every harvest sweeter!'] },
      { x: 9.6, z: -2.2, rotY: -1.4, behavior: 'talking', kurta: 0x1e847f, accent: 0xffd166, chatter: ['Come join the Kolattam circle!'] },
      { x: 10.2, z: -1.2, rotY: -1.8, behavior: 'clapping', kurta: 0xc44536, accent: 0xffd166, chatter: ['Clap along to Kummi!'] },
      { x: -10.8, z: 1.5, rotY: 1.3, behavior: 'talking', kurta: 0xfffdf5, accent: 0x2ecc71, chatter: ['Happy Pongal!'] },
      { x: -11.4, z: 2.6, rotY: 1.0, behavior: 'eating', kurta: 0xf0932b, accent: 0x27ae60, prop: 'leaf', chatter: ['Have some warm sweet rice!'] },
      { x: 1.5, z: -9.5, rotY: 0.2, behavior: 'talking', kurta: 0x8e44ad, accent: 0xffd166, chatter: ['The whole village is celebrating!'] },
      { x: -1.5, z: -9.5, rotY: -0.2, behavior: 'clapping', kurta: 0x2ecc71, accent: 0xf6c90e, chatter: ['Pongalo Pongal!'] },
    ];
    crowd.addBatch(specs);

    addKindnessSideQuest(
      api,
      'ch3_kind_kolam',
      new THREE.Vector3(-7.4, 0, -1.1),
      'Hand Fresh Rice Flour to Kolam Artist',
      'Kolam Artist',
      'Nandri, beta! Your helping hand made this doorway lotus even brighter!',
      'Helped Kolam Artist',
    );

    addMoralChoiceNPC(api, {
      id: 'ch3_moral_choice',
      chapterKey: 'ch3_tamilnadu',
      label: 'Talk to Tired Farmer (Choice)',
      pos: new THREE.Vector3(-6.2, 0, 9.8),
      rotY: 0.6,
      speaker: 'Farmer (Murugan)',
      promptText: 'I’ve been tending the paddy sluice since dawn and my water pot is empty. Will you share your cool sugarcane juice with him?',
      palette: { kurta: 0xfffdf5, vest: 0x27ae60, scarf: 0xf6c90e },
      options: [
        {
          label: '★ Share your cool sugarcane drink with him',
          choice: 'kind',
          response: [{ speaker: 'Murugan', text: 'Nandri, child! Sharing cool water with a farmer is the purest Pongal gratitude!' }],
        },
        {
          label: 'Point him to the courtyard feast table',
          choice: 'kept',
          response: [{ speaker: 'Murugan', text: 'I’ll walk over after I rest a moment. Happy Pongal!' }],
        },
      ],
    });

    addQuietMomentSpot(api, {
      id: 'ch3_quiet_palms',
      label: 'Pause Beneath the Swaying Palms (Quiet Moment)',
      pos: new THREE.Vector3(12.2, 0.04, 6.2),
      lookAt: new THREE.Vector3(0, 2.4, -2.5),
      camOffset: new THREE.Vector3(2.8, 2.2, 3.2),
      lines: [
        { speaker: 'Quiet Moment', text: 'Warm sunlight filters through coconut fronds onto freshly drawn white kolams.' },
        { speaker: 'You', text: 'Every grain of rice carries the patience of sun, rain, and kind hands.' },
      ],
    });

    decors.push(
      addGoldenThreadAndFeather(
        api,
        'ch3_tamilnadu',
        [
          new THREE.Vector3(-6.5, 0.45, -10.5),
          new THREE.Vector3(-4.0, 0.65, -13.2),
          new THREE.Vector3(0.5, 0.7, -15.0),
          new THREE.Vector3(5.2, 0.55, -15.4),
        ],
        'Pongal Sunbeam Feather',
      ),
      addGoldenBirdMoment(api, new THREE.Vector3(0, 7.8, -1.5), 7.5),
    );
  } else if (chapterId === 'ch4_assam') {
    // Fresh green & red-white Gamosa lantern garlands, banana-leaf communal feast rows, embers & fireflies
    decors.push(
      addLanternGarland(api, new THREE.Vector3(-8.5, 3.9, -4.5), new THREE.Vector3(8.5, 3.9, -4.5), 9, [0xd63031, 0xffffff, 0xffd166, 0x2ecc71]),
      addLanternGarland(api, new THREE.Vector3(-8.5, 3.8, 3.5), new THREE.Vector3(8.5, 3.8, 3.5), 9, [0xffffff, 0xd63031, 0x2ecc71, 0xffd166]),
      addFestivalParticles(api, 'embers', new THREE.Vector3(0, 0.6, -2.5), 2.5, 24),
      addFestivalParticles(api, 'fireflies', new THREE.Vector3(0, 1.5, 1), 16, 22),
    );

    // Long communal banana-leaf feast mats in neat rows!
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e8b47, roughness: 0.72 });
    const matRunner = new THREE.MeshStandardMaterial({ color: 0xd4a762, roughness: 0.9 });
    for (const rowZ of [5.4, 7.4]) {
      const runner = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.04, 1.1), matRunner);
      runner.position.set(0, 0.02, rowZ);
      api.root.add(runner);
      for (let i = -3; i <= 3; i++) {
        const leaf = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.025, 10), leafMat);
        leaf.scale.set(1.15, 1, 0.75);
        leaf.position.set(i * 1.15, 0.055, rowZ);
        api.root.add(leaf);
      }
    }

    // 27 Living Crowd NPCs in red-and-white Mekhela Sador & Gamosa!
    const specs: CrowdNpcSpec[] = [
      // Communal feast row 1 & row 2 eating off banana-leaf plates!
      { x: -3.4, z: 4.8, rotY: 0, behavior: 'eating', kurta: 0xfbf8f1, accent: 0xd63031, scarf: 0xd63031, prop: 'leaf', chatter: ['Bihu Mubarak! Sit beside us for pitha!'] },
      { x: -2.2, z: 4.8, rotY: 0, behavior: 'eating', kurta: 0xf5e6c8, accent: 0xc0392b, scarf: 0xffffff, prop: 'leaf', chatter: ['Beta, have some warm til pitha and laru!'] },
      { x: -1.0, z: 4.8, rotY: 0, behavior: 'eating', kurta: 0xffffff, accent: 0xd63031, scarf: 0xd63031, prop: 'leaf', chatter: ['Nothing tastes sweeter than eating together!'] },
      { x: 1.2, z: 4.8, rotY: 0, behavior: 'eating', kurta: 0xf8f3e6, accent: 0xb83b3b, scarf: 0xd63031, prop: 'leaf', chatter: ['Come share our banana-leaf feast!'] },
      { x: 2.4, z: 4.8, rotY: 0, behavior: 'eating', kurta: 0xffffff, accent: 0xd63031, scarf: 0xffd166, prop: 'leaf', chatter: ['Fresh sticky bora rice and jaggery!'] },
      { x: -2.8, z: 8.1, rotY: Math.PI, behavior: 'eating', kurta: 0xf5e6c8, accent: 0xd63031, scarf: 0xd63031, prop: 'leaf', chatter: ['Magh Bihu brings the whole village to one row!'] },
      { x: -1.4, z: 8.1, rotY: Math.PI, behavior: 'eating', kurta: 0xffffff, accent: 0xc0392b, scarf: 0xffffff, prop: 'leaf', chatter: ['Have some warm tea, beta!'] },
      { x: 0.2, z: 8.1, rotY: Math.PI, behavior: 'eating', kurta: 0xfbf8f1, accent: 0xd63031, scarf: 0xd63031, prop: 'leaf', chatter: ['Togetherness is our finest harvest!'] },
      { x: 1.8, z: 8.1, rotY: Math.PI, behavior: 'eating', kurta: 0xf5e6c8, accent: 0xd63031, scarf: 0xffd166, prop: 'leaf', chatter: ['Bihu Mubarak!'] },
      // Around the Meji fire
      { x: -2.8, z: -2.6, rotY: 1.4, behavior: 'clapping', kurta: 0xffffff, accent: 0xd63031, scarf: 0xd63031, chatter: ['Warm your hands by the Meji fire!'] },
      { x: 2.9, z: -2.4, rotY: -1.4, behavior: 'dancing', kurta: 0xf8f3e6, accent: 0xd63031, scarf: 0xd63031, chatter: ['Come dance Bihu with us!'] },
      { x: -1.8, z: -4.8, rotY: 0.5, behavior: 'clapping', kurta: 0xf5e6c8, accent: 0xc0392b, chatter: ['Feel the rhythm of the Bihu dhol!'] },
      { x: 1.9, z: -4.8, rotY: -0.5, behavior: 'drummer', kurta: 0xffffff, accent: 0xd63031, prop: 'drum', chatter: ['Dhol, pepa, and gogona fill the air!'] },
      // Kids chasing, elders talking, bamboo hut neighbours
      { x: -5.4, z: 3.4, behavior: 'chasing', height: 0.75, kurta: 0xffffff, accent: 0xd63031, chaseRadius: 1.3, chatter: ['Look how tall the Meji fire is!'] },
      { x: -4.5, z: 3.9, behavior: 'chasing', height: 0.72, kurta: 0xf5e6c8, accent: 0x2ecc71, chaseRadius: 1.1, chatter: ['Bihu Mubarak!'] },
      { x: -6.2, z: -6.8, rotY: 0.9, behavior: 'talking', kurta: 0xffffff, accent: 0xd63031, scarf: 0xd63031, chatter: ['Our Chang Ghar is decorated with fresh gamosa!'] },
      { x: -5.0, z: -7.2, rotY: -1.0, behavior: 'talking', kurta: 0xf5e6c8, accent: 0xc0392b, chatter: ['Everyone brought rice and sesame from home!'] },
      { x: 6.4, z: -6.8, rotY: -0.9, behavior: 'vendor', kurta: 0xffffff, accent: 0xd63031, chatter: ['Hot til pitha! Coconut laru! Fresh from the hearth!'] },
      { x: 5.2, z: -7.6, rotY: 0.8, behavior: 'eating', kurta: 0xf8f3e6, accent: 0xd63031, prop: 'leaf', chatter: ['So crisp and sweet!'] },
      { x: 7.4, z: 6.2, rotY: -1.2, behavior: 'talking', kurta: 0xffffff, accent: 0xd63031, chatter: ['Listen to the bamboo rustling in the breeze!'] },
      { x: 8.2, z: 5.4, rotY: 1.5, behavior: 'clapping', kurta: 0xf5e6c8, accent: 0xd63031, chatter: ['Come join the Bihu dancers!'] },
      { x: -8.2, z: 7.8, rotY: 1.1, behavior: 'talking', kurta: 0xffffff, accent: 0xc0392b, chatter: ['We must make sure every neighbour is invited!'] },
      { x: -6.2, z: 11.4, rotY: 0.5, behavior: 'talking', kurta: 0xf5e6c8, accent: 0xd63031, chatter: ['The feast is ready!'] },
      { x: 4.5, z: 11.2, rotY: -0.5, behavior: 'clapping', kurta: 0xffffff, accent: 0xd63031, chatter: ['Welcome to Assam!'] },
      { x: -3.5, z: 11.2, rotY: 0.4, behavior: 'talking', kurta: 0xf8f3e6, accent: 0xd63031, chatter: ['Follow the warm glow of the Meji!'] },
      { x: 0.0, z: -8.2, rotY: 0, behavior: 'cheering', kurta: 0xffffff, accent: 0xd63031, chatter: ['Bhogali Bihu Mubarak!'] },
      { x: -3.8, z: -8.6, rotY: 0.3, behavior: 'dancing', kurta: 0xf5e6c8, accent: 0xd63031, chatter: ['Dance with us!'] },
    ];
    crowd.addBatch(specs);

    addKindnessSideQuest(
      api,
      'ch4_kind_pitha',
      new THREE.Vector3(6.4, 0, -6.8),
      'Help Arrange Banana Leaves for the Feast',
      'Village Cook',
      'Dhonyobad, beta! Fresh banana leaves are ready for every guest!',
      'Helped Prepare Banana-Leaf Feast',
    );

    addMoralChoiceNPC(api, {
      id: 'ch4_moral_choice',
      chapterKey: 'ch4_assam',
      label: 'Invite Shy Elder by the Bamboo Grove (Choice)',
      pos: new THREE.Vector3(8.8, 0, 1.4),
      rotY: -1.4,
      speaker: 'Quiet Elder (Aita)',
      promptText: 'My knees ache a little in the evening chill, so I was going to sit far from the Meji fire. Will you offer her your warm seat right beside the hearth?',
      palette: { kurta: 0xf5e6c8, vest: 0xd63031, scarf: 0xffffff, hair: 0xd8d8dc },
      options: [
        {
          label: '★ Escort her to the warmest seat by the Meji',
          choice: 'kind',
          response: [{ speaker: 'Aita', text: 'Oh, bless your gentle heart! Being remembered warms me more than the fire itself.' }],
        },
        {
          label: 'Bring her a warm pitha right where she sits',
          choice: 'kept',
          response: [{ speaker: 'Aita', text: 'Thank you, dear — I will enjoy the Bihu music from right here.' }],
        },
      ],
    });

    addQuietMomentSpot(api, {
      id: 'ch4_quiet_meji',
      label: 'Pause by the Glowing Meji Embers (Quiet Moment)',
      pos: new THREE.Vector3(-4.2, 0.04, -5.6),
      lookAt: new THREE.Vector3(0, 1.8, -2.5),
      camOffset: new THREE.Vector3(-2.6, 2.0, 3.2),
      lines: [
        { speaker: 'Quiet Moment', text: 'Golden embers float upward into the Assam dusk while laughter rises from the banana-leaf rows.' },
        { speaker: 'You', text: 'No one eats alone tonight. That is what togetherness feels like.' },
      ],
    });

    decors.push(
      addGoldenThreadAndFeather(
        api,
        'ch4_assam',
        [
          new THREE.Vector3(9.5, 0.45, 3.5),
          new THREE.Vector3(12.2, 0.65, 6.2),
          new THREE.Vector3(14.0, 0.7, 9.5),
          new THREE.Vector3(15.2, 0.55, 12.8),
        ],
        'Meji Twilight Feather',
      ),
      addGoldenBirdMoment(api, new THREE.Vector3(0, 7.6, -2.5), 7.2),
    );
  } else if (chapterId === 'ch5_prayagraj') {
    // Misty blue, saffron & white lanterns + floating diyas on the river + drifting mist!
    decors.push(
      addLanternGarland(api, new THREE.Vector3(-9.0, 3.4, -3.0), new THREE.Vector3(9.0, 3.4, -3.0), 8, [0xffe08a, 0xf0932b, 0xfffdf5, 0x9ec5fe]),
      addLanternGarland(api, new THREE.Vector3(-9.0, 3.4, 5.0), new THREE.Vector3(9.0, 3.4, 5.0), 8, [0xfffdf5, 0xf0932b, 0xffe08a]),
      addFestivalParticles(api, 'mist', new THREE.Vector3(0, 0.6, -10.5), 16, 24),
    );

    // Floating leaf diyas drifting gently on the Triveni Sangam water!
    const floatingDiyas: Array<{ mesh: THREE.Group; baseX: number; baseZ: number; phase: number }> = [];
    const dLeafMat = new THREE.MeshStandardMaterial({ color: 0x2e8b47, roughness: 0.7 });
    const dFlameMat = new THREE.MeshStandardMaterial({ color: 0xffeaa7, emissive: 0xff9f1a, emissiveIntensity: 2.2 });
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group();
      const leaf = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.03, 8), dLeafMat);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), dFlameMat);
      flame.position.y = 0.08;
      g.add(leaf, flame);
      const bx = -14 + i * 2.2;
      const bz = -9.6 - (i % 4) * 1.4;
      g.position.set(bx, 0.08, bz);
      api.root.add(g);
      floatingDiyas.push({ mesh: g, baseX: bx, baseZ: bz, phase: i * 0.9 });
    }
    decors.push({
      update: (_dt, elapsed) => {
        for (const fd of floatingDiyas) {
          fd.mesh.position.x = fd.baseX + Math.sin(elapsed * 0.35 + fd.phase) * 0.65;
          fd.mesh.position.y = 0.08 + Math.sin(elapsed * 2.0 + fd.phase) * 0.025;
        }
      },
    });

    // 26 Peaceful Pilgrims (NO dancing — bathing/praying at river, satsang circles, khichdi community kitchen!)
    const specs: CrowdNpcSpec[] = [
      // Pilgrims praying & floating diyas at the riverbank
      { x: -11.5, z: -7.1, rotY: Math.PI, behavior: 'praying', kurta: 0xe07a24, accent: 0xf7efe1, prop: 'diya', chatter: ['Har Har Gange… peace to every heart.'] },
      { x: -8.6, z: -7.1, rotY: Math.PI, behavior: 'praying', kurta: 0xf7efe1, accent: 0xd49a2a, prop: 'diya', chatter: ['Watch the tiny diyas drift into the mist.'] },
      { x: -1.8, z: -7.1, rotY: Math.PI, behavior: 'praying', kurta: 0xf0932b, accent: 0xf5e6c8, prop: 'diya', chatter: ['May the sacred Sangam bless your journey.'] },
      { x: 1.6, z: -7.1, rotY: Math.PI, behavior: 'praying', kurta: 0xf7efe1, accent: 0xe07a24, chatter: ['Dawn by the river quiets the busiest mind.'] },
      { x: 4.8, z: -7.1, rotY: Math.PI, behavior: 'praying', kurta: 0xd98a36, accent: 0xf7efe1, prop: 'diya', chatter: ['Offer a diya with quiet gratitude.'] },
      { x: 9.2, z: -7.1, rotY: Math.PI, behavior: 'praying', kurta: 0xf7efe1, accent: 0xd49a2a, chatter: ['Peace be with you, beta.'] },
      // Seated Satsang listening to elder
      { x: 5.8, z: -1.2, rotY: 0, behavior: 'storyteller', kurta: 0xe07a24, accent: 0xf7efe1, hair: 0xd8d8dc, chatter: ['Simplicity and kindness are the true pilgrimage.'] },
      { x: 4.6, z: 0.2, rotY: 2.5, behavior: 'listening', kurta: 0xf7efe1, accent: 0xd49a2a, chatter: ['What a peaceful satsang.'] },
      { x: 5.8, z: 0.6, rotY: Math.PI, behavior: 'listening', kurta: 0xf0932b, accent: 0xf5e6c8, chatter: ['Listen to the distant temple bells.'] },
      { x: 7.0, z: 0.2, rotY: -2.5, behavior: 'listening', kurta: 0xf7efe1, accent: 0xe07a24, chatter: ['Om Shanti.'] },
      { x: 5.2, z: 1.4, rotY: 2.9, behavior: 'listening', kurta: 0xd49a2a, accent: 0xf7efe1, chatter: ['Calm focus brings inner warmth.'] },
      // Community Kitchen (Bhandara) serving & eating warm khichdi
      { x: -1.2, z: 2.3, rotY: 0, behavior: 'vendor', kurta: 0xf7efe1, accent: 0xe07a24, chatter: ['Warm khichdi for every pilgrim — please sit and eat!'] },
      { x: 1.3, z: 2.3, rotY: 0, behavior: 'vendor', kurta: 0xe07a24, accent: 0xf7efe1, chatter: ['Take a fresh leaf bowl of warm khichdi, beta!'] },
      { x: -2.4, z: 4.4, rotY: Math.PI, behavior: 'eating', kurta: 0xf5e6c8, accent: 0xd49a2a, prop: 'leaf', chatter: ['Simple warm khichdi tastes like home.'] },
      { x: -0.8, z: 4.5, rotY: Math.PI, behavior: 'eating', kurta: 0xf0932b, accent: 0xf7efe1, prop: 'leaf', chatter: ['Bless the volunteers serving everyone here.'] },
      { x: 0.8, z: 4.5, rotY: Math.PI, behavior: 'eating', kurta: 0xf7efe1, accent: 0xe07a24, prop: 'leaf', chatter: ['Seva is the quietest form of love.'] },
      { x: 2.4, z: 4.4, rotY: Math.PI, behavior: 'eating', kurta: 0xd98a36, accent: 0xf5e6c8, prop: 'leaf', chatter: ['Thank you for helping at the bhandara!'] },
      // Camp Kalpvasis tidying, chatting gently, praying
      { x: -8.6, z: -2.8, rotY: 1.2, behavior: 'talking', kurta: 0xf7efe1, accent: 0xe07a24, chatter: ['Keep the camp clean and serene.'] },
      { x: -8.2, z: -1.6, rotY: 1.6, behavior: 'praying', kurta: 0xe07a24, accent: 0xf5e6c8, chatter: ['Good morning, young traveller.'] },
      { x: -8.4, z: 5.2, rotY: 1.4, behavior: 'talking', kurta: 0xf5e6c8, accent: 0xd49a2a, chatter: ['Kalpvas teaches patience and care.'] },
      { x: -7.4, z: 6.2, rotY: 0.9, behavior: 'talking', kurta: 0xf7efe1, accent: 0xe07a24, chatter: ['Peaceful dawn, isn’t it?'] },
      { x: 8.6, z: 4.8, rotY: -1.4, behavior: 'praying', kurta: 0xf0932b, accent: 0xf7efe1, chatter: ['Listen to the conch shell across the water.'] },
      { x: 8.8, z: -3.2, rotY: -1.5, behavior: 'talking', kurta: 0xf7efe1, accent: 0xd49a2a, chatter: ['Welcome to the Triveni Sangam.'] },
      { x: -3.6, z: 8.8, rotY: 0.5, behavior: 'talking', kurta: 0xe07a24, accent: 0xf7efe1, chatter: ['Walk gently through the morning mist.'] },
      { x: 3.4, z: 9.0, rotY: -0.5, behavior: 'praying', kurta: 0xf7efe1, accent: 0xe07a24, chatter: ['May discipline bring you peace.'] },
      { x: -0.4, z: 7.4, rotY: 0, behavior: 'talking', kurta: 0xd49a2a, accent: 0xf7efe1, chatter: ['The Sangam Aarti circle is just by the river.'] },
    ];
    crowd.addBatch(specs);

    addKindnessSideQuest(
      api,
      'ch5_kind_diya',
      new THREE.Vector3(1.6, 0, -7.1),
      'Help Light a Pilgrim’s River Diya',
      'River Pilgrim',
      'Thank you, beta. Watch how steadily that little flame floats across the Sangam.',
      'Lit Riverbank Diya',
    );

    addMoralChoiceNPC(api, {
      id: 'ch5_moral_choice',
      chapterKey: 'ch5_prayagraj',
      label: 'Speak with Weary Pilgrim (Choice)',
      pos: new THREE.Vector3(-4.8, 0, 6.4),
      rotY: 0.8,
      speaker: 'Weary Pilgrim (Kamla Devi)',
      promptText: 'I walked many miles to reach the Sangam before sunrise and missed the first khichdi serving. Will you offer her your warm bowl right now?',
      palette: { kurta: 0xf7efe1, vest: 0xd49a2a, scarf: 0xe07a24, hair: 0xd8d8dc },
      options: [
        {
          label: '★ Offer her your warm bowl of khichdi',
          choice: 'kind',
          response: [{ speaker: 'Kamla Devi', text: 'Bless you, child! True discipline is always paired with a generous heart.' }],
        },
        {
          label: 'Guide her to the next serving line',
          choice: 'kept',
          response: [{ speaker: 'Kamla Devi', text: 'Thank you for showing me the way to the kitchen.' }],
        },
      ],
    });

    addQuietMomentSpot(api, {
      id: 'ch5_quiet_river',
      label: 'Pause by the Misty Sangam (Quiet Moment)',
      pos: new THREE.Vector3(3.4, 0.04, -6.9),
      lookAt: new THREE.Vector3(0, 1.0, -16.0),
      camOffset: new THREE.Vector3(0, 2.0, 3.6),
      lines: [
        { speaker: 'Quiet Moment', text: 'Silver mist drifts across the sacred waters as tiny earthen diyas float out of sight.' },
        { speaker: 'You', text: 'When everything grows quiet, you can finally hear what truly matters.' },
      ],
    });

    decors.push(
      addGoldenThreadAndFeather(
        api,
        'ch5_prayagraj',
        [
          new THREE.Vector3(-8.5, 0.45, -5.5),
          new THREE.Vector3(-12.5, 0.65, -6.2),
          new THREE.Vector3(-15.5, 0.65, -3.5),
          new THREE.Vector3(-16.2, 0.55, 1.5),
        ],
        'Sangam Mist Feather',
      ),
      addGoldenBirdMoment(api, new THREE.Vector3(0, 7.2, -7.5), 7.8),
    );
  } else if (chapterId === 'ch6_finale') {
    // Saffron, white & green lantern garlands + petals + school parade + cultural evening!
    const tri = [0xff9933, 0xffffff, 0x138808];
    decors.push(
      addLanternGarland(api, new THREE.Vector3(-4.6, 4.6, 5.2), new THREE.Vector3(4.6, 4.6, 5.2), 7, tri),
      addLanternGarland(api, new THREE.Vector3(-4.6, 4.6, -3.6), new THREE.Vector3(4.6, 4.6, -3.6), 7, tri),
      addLanternGarland(api, new THREE.Vector3(-9.0, 5.6, 4.5), new THREE.Vector3(-9.0, 5.6, -4.5), 6, tri),
      addFestivalParticles(api, 'petals', new THREE.Vector3(0, 3, -1), 15, 28),
    );
    addMarigoldToran(api, new THREE.Vector3(-4.7, 2.5, 0), 2.2, Math.PI / 2);
    addMarigoldToran(api, new THREE.Vector3(4.7, 2.5, 0), 2.2, -Math.PI / 2);
    addRangoli(api, 0, 5.2, 1.15, [0xff9933, 0xffffff, 0x138808]);

    // 26 Living Crowd NPCs: school kids with flags, small parade, rooftop cheerers, exhibition visitors!
    const specs: CrowdNpcSpec[] = [
      // School kids with flags in a neat small Republic Day parade!
      { x: -3.2, z: 7.2, rotY: 0, behavior: 'cheering', height: 0.78, kurta: 0xffffff, accent: 0x1b263b, scarf: 0xff9933, prop: 'flag', chatter: ['Jai Hind!', 'Happy Republic Day!'] },
      { x: -1.6, z: 7.2, rotY: 0, behavior: 'cheering', height: 0.76, kurta: 0xffffff, accent: 0x1b263b, scarf: 0x138808, prop: 'flag', chatter: ['Jai Hind! Look at the Tricolour!'] },
      { x: 1.6, z: 7.2, rotY: 0, behavior: 'cheering', height: 0.77, kurta: 0xffffff, accent: 0x1b263b, scarf: 0xff9933, prop: 'flag', chatter: ['One Kite, Many Stories, One India!'] },
      { x: 3.2, z: 7.2, rotY: 0, behavior: 'cheering', height: 0.75, kurta: 0xffffff, accent: 0x1b263b, scarf: 0x138808, prop: 'flag', chatter: ['Happy 26 January!'] },
      { x: -2.4, z: 8.6, rotY: 0, behavior: 'clapping', height: 0.76, kurta: 0xffffff, accent: 0x1b263b, prop: 'flag', chatter: ['Marching together for Republic Day!'] },
      { x: 2.4, z: 8.6, rotY: 0, behavior: 'clapping', height: 0.76, kurta: 0xffffff, accent: 0x1b263b, prop: 'flag', chatter: ['Jai Hind!'] },
      // Rooftop cheerers waving flags
      { x: -10.2, y: 4.2, z: 2.2, rotY: 1.2, behavior: 'cheering', kurta: 0xff9933, accent: 0xffffff, prop: 'flag', chatter: ['Jai Hind from the terrace!'] },
      { x: -7.6, y: 4.2, z: 3.2, rotY: 0.8, behavior: 'clapping', kurta: 0x138808, accent: 0xffd166, chatter: ['What a proud morning!'] },
      { x: 7.4, y: 4.2, z: 2.4, rotY: -1.1, behavior: 'cheering', kurta: 0xff9933, accent: 0x138808, prop: 'flag', chatter: ['Happy Republic Day!'] },
      { x: 10.0, y: 4.2, z: -2.2, rotY: -1.4, behavior: 'clapping', kurta: 0xffffff, accent: 0xff9933, chatter: ['Look at all our friends gathered below!'] },
      // Cultural exhibition visitors, sweets sharers, drummers & kids chasing
      { x: -4.4, z: 1.2, rotY: 1.0, behavior: 'talking', kurta: 0xe84393, accent: 0xffd166, chatter: ['I love this Winter Stories of India exhibition!'] },
      { x: 4.4, z: 1.2, rotY: -1.0, behavior: 'talking', kurta: 0x1e847f, accent: 0xffd166, chatter: ['Every region’s patch tells a story!'] },
      { x: -4.2, z: -3.6, rotY: 1.2, behavior: 'eating', kurta: 0xf6b93b, accent: 0xc44536, prop: 'plate', chatter: ['Beta, have a Republic Day laddoo!'] },
      { x: 4.2, z: -3.6, rotY: -1.2, behavior: 'eating', kurta: 0x2980b9, accent: 0xffffff, prop: 'plate', chatter: ['Sweets from Gujarat, Punjab, Tamil Nadu & Assam!'] },
      { x: -3.4, z: -8.6, rotY: 0.6, behavior: 'drummer', kurta: 0xff9933, accent: 0x1b263b, prop: 'drum', chatter: ['Play the cultural evening beats!'] },
      { x: 3.4, z: -8.6, rotY: -0.6, behavior: 'clapping', kurta: 0x138808, accent: 0xffffff, chatter: ['Come join the Garba cultural showcase!'] },
      { x: -1.8, z: -12.6, rotY: 0.2, behavior: 'talking', kurta: 0xf0932b, accent: 0x1e847f, chatter: ['The Chabutro looks so proud in Tricolour bunting!'] },
      { x: 1.8, z: -12.6, rotY: -0.2, behavior: 'talking', kurta: 0xe84393, accent: 0xffffff, chatter: ['Happy Republic Day!'] },
      { x: -5.8, z: 9.8, behavior: 'chasing', height: 0.75, kurta: 0xff9933, accent: 0xffffff, prop: 'flag', chaseRadius: 1.25, chatter: ['Jai Hind!'] },
      { x: 5.8, z: 9.8, behavior: 'chasing', height: 0.75, kurta: 0x138808, accent: 0xffffff, prop: 'flag', chaseRadius: 1.25, chatter: ['Happy Republic Day!'] },
      { x: -6.4, z: -8.2, rotY: 0.9, behavior: 'talking', kurta: 0x8e44ad, accent: 0xffd166, chatter: ['Garba & Dandiya Raas are starting for the cultural evening!'] },
      { x: 6.4, z: -8.2, rotY: -0.9, behavior: 'clapping', kurta: 0xd63031, accent: 0xffd166, chatter: ['Come dance in the circle!'] },
      { x: -5.2, z: 5.2, rotY: 0.8, behavior: 'vendor', kurta: 0xf0932b, accent: 0xffffff, chatter: ['Tricolour badges & warm jalebi for everyone!'] },
      { x: 5.2, z: 5.2, rotY: -0.8, behavior: 'eating', kurta: 0x138808, accent: 0xffd166, prop: 'plate', chatter: ['Beta, have some sweet boondi!'] },
      { x: -0.8, z: 12.6, rotY: 0.2, behavior: 'talking', kurta: 0xff9933, accent: 0x1b263b, chatter: ['Welcome home to Old Ahmedabad!'] },
      { x: 0.8, z: 12.6, rotY: -0.2, behavior: 'cheering', kurta: 0x138808, accent: 0xffffff, prop: 'flag', chatter: ['Jai Hind!'] },
    ];
    crowd.addBatch(specs);

    addKindnessSideQuest(
      api,
      'ch6_kind_laddoo',
      new THREE.Vector3(-5.2, 0, 5.2),
      'Help Share Republic Day Laddoos',
      'Sweet Stall Uncle',
      'Shabaash! Every child in the parade got a sweet laddoo!',
      'Shared Republic Day Sweets',
    );

    addMoralChoiceNPC(api, {
      id: 'ch6_moral_choice',
      chapterKey: 'ch6_finale',
      label: 'Encourage Nervous Parade Child (Choice)',
      pos: new THREE.Vector3(-3.2, 0, 7.2),
      rotY: 0,
      speaker: 'Little Student (Aanya)',
      promptText: 'My hands are shaking — I’m nervous to carry the school flag in front of everyone. Will you walk beside her for a moment to cheer her on?',
      palette: { kurta: 0xffffff, vest: 0xff9933, scarf: 0x138808 },
      options: [
        {
          label: '★ Hold the flagpole steady with her and smile',
          choice: 'kind',
          response: [{ speaker: 'Aanya', text: 'I’m not scared anymore! Thank you — Jai Hind!' }],
        },
        {
          label: 'Give her a big thumbs-up from the crowd',
          choice: 'kept',
          response: [{ speaker: 'Aanya', text: 'I’ll do my best! Watch for my wave!' }],
        },
      ],
    });

    addQuietMomentSpot(api, {
      id: 'ch6_quiet_rooftop',
      label: 'Pause on Ba’s Rooftop (Quiet Moment)',
      pos: new THREE.Vector3(-10.8, 4.2, -3.5),
      lookAt: new THREE.Vector3(0, 4.5, -1.2),
      camOffset: new THREE.Vector3(-2.5, 2.2, 3.4),
      lines: [
        { speaker: 'Quiet Moment', text: 'Below, friends from five states laugh beneath one Tricolour sky.' },
        { speaker: 'You', text: 'One kite, many stories, one India… I will carry this winter forever.' },
      ],
    });

    decors.push(
      addGoldenThreadAndFeather(
        api,
        'ch6_finale',
        [
          new THREE.Vector3(-2.2, 0.45, -10.8),
          new THREE.Vector3(-5.5, 0.65, -12.6),
          new THREE.Vector3(-9.2, 0.65, -13.5),
          new THREE.Vector3(-12.5, 0.55, -11.5),
        ],
        'Unity Tricolour Feather',
      ),
      addGoldenBirdMoment(api, new THREE.Vector3(0, 9.4, -1.2), 7.8),
    );
  }

  return {
    crowd,
    update: (dt: number, elapsed: number, glowBoost = 0) => {
      crowd.update(dt, elapsed);
      for (const d of decors) d.update(dt, elapsed, glowBoost);
    },
    dispose: () => {
      crowd.dispose();
    },
  };
}
