import { setTouchControls } from '@pillowfort/web-kit/platform';
import { CHAPTER_LIST, PATCHES, type ChapterId, type DialogueLine, type PatchId, type SaveData } from '../types';
import { BA_ATTIC_SECRET_LETTER, BA_LETTERS, BA_NAVRATRI_MEMORY, PASSPORT_STAMPS } from './lettersData';

export interface UICallbacks {
  onNewGame: () => void;
  onContinueGame: () => void;
  onSelectChapter: (id: ChapterId) => void;
  onTogglePause: () => void;
  onResume: () => void;
  onReturnTitle: () => void;
  onToggleMute: () => boolean;
  onInteractClick: () => void;
  onCameraLook: (dx: number, dy: number) => void;
}

export class GameUI {
  private titleScreen = document.getElementById('title-screen')!;
  private hudTop = document.getElementById('hud-top')!;
  private chapterLabel = document.getElementById('chapter-label')!;
  private objectiveText = document.getElementById('objective-text')!;
  private collectiblePill = document.getElementById('collectible-pill')!;
  private collectibleLabel = document.getElementById('collectible-label')!;
  private collectibleVal = document.getElementById('collectible-val')!;
  private warmthVal = document.getElementById('warmth-val');
  private featherVal = document.getElementById('feather-val');
  private scoreVal = document.getElementById('score-val')!;
  private btnQuilt = document.getElementById('btn-quilt')!;
  private btnMute = document.getElementById('btn-mute')!;
  private btnPause = document.getElementById('btn-pause')!;
  private btnContinue = document.getElementById('btn-continue')!;

  private interactPrompt = document.getElementById('interact-prompt')!;
  private interactKey = document.getElementById('interact-key')!;
  private interactLabel = document.getElementById('interact-label')!;

  private dialogueBox = document.getElementById('dialogue-box')!;
  private dialogueSpeaker = document.getElementById('dialogue-speaker')!;
  private dialogueText = document.getElementById('dialogue-text')!;

  private toastBanner = document.getElementById('toast-banner')!;
  private minigameHud = document.getElementById('minigame-hud')!;

  private modalChapters = document.getElementById('modal-chapters')!;
  private chapterListEl = document.getElementById('chapter-list')!;
  private modalQuilt = document.getElementById('modal-quilt')!;
  private quiltGrid = document.getElementById('quilt-grid')!;
  private quiltSummary = document.getElementById('quilt-summary')!;
  private passportGrid = document.getElementById('passport-grid');
  private lettersList = document.getElementById('letters-list');
  private atticContent = document.getElementById('attic-content');
  private modalPause = document.getElementById('modal-pause')!;
  private modalKolam = document.getElementById('modal-kolam')!;
  private kolamBoard = document.getElementById('kolam-board')!;
  private kolamSvg = document.getElementById('kolam-svg') as unknown as SVGSVGElement;
  private kolamGrid = document.getElementById('kolam-grid')!;
  private kolamStatus = document.getElementById('kolam-status')!;

  private modalChoice = document.getElementById('modal-choice');
  private choiceSpeaker = document.getElementById('choice-speaker');
  private choicePrompt = document.getElementById('choice-prompt');
  private btnChoice0 = document.getElementById('btn-choice-0');
  private btnChoice1 = document.getElementById('btn-choice-1');

  private modalLetter = document.getElementById('modal-letter');
  private letterKicker = document.getElementById('letter-kicker');
  private letterTitle = document.getElementById('letter-title');
  private letterSilhouette = document.getElementById('letter-silhouette');
  private letterVoice = document.getElementById('letter-voice');
  private letterBody1 = document.getElementById('letter-body-1');
  private letterBody2 = document.getElementById('letter-body-2');
  private letterClosing = document.getElementById('letter-closing');
  private letterHook = document.getElementById('letter-hook');
  private btnLetterContinue = document.getElementById('btn-letter-continue');

  private endingOverlay = document.getElementById('ending-overlay')!;
  private endingKicker = document.getElementById('ending-kicker')!;
  private endingTitle = document.getElementById('ending-title')!;
  private endingText = document.getElementById('ending-text')!;
  private btnEndingNext = document.getElementById('btn-ending-next')!;
  private btnEndingReplay = document.getElementById('btn-ending-replay')!;

  private dialogueQueue: DialogueLine[] = [];
  private dialogueCallback: (() => void) | null = null;
  private toastTimer = 0;
  private isCoarse = false;
  private callbacks: UICallbacks;

  public dialogueOpen = false;
  public modalOpen = false;
  public currentObjective = '';

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;
    this.isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    if (this.isCoarse) {
      const hint = document.getElementById('title-controls-hint');
      if (hint) {
        hint.innerHTML = '<strong>Touch Pad</strong> Move &amp; Look &nbsp;•&nbsp; <strong>Jump / Interact</strong> Buttons &nbsp;•&nbsp; <strong>Tap Prompts</strong> to Talk &amp; Collect';
      }
      this.interactKey.textContent = 'TAP';
    }

    document.getElementById('btn-new-game')!.addEventListener('click', () => this.callbacks.onNewGame());
    this.btnContinue.addEventListener('click', () => this.callbacks.onContinueGame());
    document.getElementById('btn-play-ch2')?.addEventListener('click', () => this.callbacks.onSelectChapter('ch2_punjab'));
    document.getElementById('btn-chapters')!.addEventListener('click', () => this.openChapterSelect());
    document.getElementById('btn-close-chapters')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-kolam')?.addEventListener('click', () => this.closeModals());

    this.btnQuilt.addEventListener('click', () => this.openQuilt());
    document.getElementById('btn-close-quilt')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-open-chapters-from-quilt')!.addEventListener('click', () => {
      this.modalQuilt.classList.add('hidden');
      this.openChapterSelect();
    });

    // Memory Book tab switching
    const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('.book-tab'));
    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab || 'quilt';
        tabs.forEach((b) => b.classList.toggle('active', b === btn));
        ['quilt', 'passport', 'letters', 'attic'].forEach((id) => {
          document.getElementById(`tab-${id}`)?.classList.toggle('hidden', id !== target);
        });
      });
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.btnMute.textContent = muted ? 'Muted' : 'Sound';
    });

    this.btnPause.addEventListener('click', () => this.callbacks.onTogglePause());
    document.getElementById('btn-resume')!.addEventListener('click', () => this.callbacks.onResume());
    document.getElementById('btn-pause-quilt')!.addEventListener('click', () => {
      this.modalPause.classList.add('hidden');
      this.openQuilt();
    });
    document.getElementById('btn-pause-chapters')!.addEventListener('click', () => {
      this.modalPause.classList.add('hidden');
      this.openChapterSelect();
    });
    document.getElementById('btn-pause-title')!.addEventListener('click', () => {
      this.closeModals();
      this.callbacks.onReturnTitle();
    });

    this.interactPrompt.addEventListener('click', () => this.callbacks.onInteractClick());
    this.dialogueBox.addEventListener('click', () => this.advanceDialogue());
  }

  public setReady(): void {
    this.titleScreen.setAttribute('data-gate', 'ready');
  }

  public showTitle(hasSave: boolean): void {
    this.closeModals();
    this.hideEnding();
    this.hideMinigameHud();
    this.hideDialogue();
    this.setInteractPrompt(null);
    this.hudTop.classList.add('hidden');
    this.titleScreen.classList.remove('hidden');
    this.btnContinue.classList.toggle('hidden', !hasSave);
    setTouchControls(null);
  }

  public showGameplay(save: SaveData, chapterId: ChapterId): void {
    this.titleScreen.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    const meta = CHAPTER_LIST.find((c) => c.id === chapterId);
    this.chapterLabel.textContent = meta ? `${meta.region} • ${meta.subtitle}` : 'DORI';
    this.updateStats(save);
    this.enableTouchControls();
  }

  public enableTouchControls(): void {
    if (this.dialogueOpen || this.modalOpen) {
      setTouchControls(null);
      return;
    }
    setTouchControls({
      dpad: 'wasd',
      a: { label: 'Jump', key: 'Space' },
      b: { label: 'Use', key: 'KeyE' },
      x: { label: 'Run', key: 'ShiftLeft' },
      look: (dx, dy) => this.callbacks.onCameraLook(dx, dy),
    });
  }

  public updateStats(save: SaveData): void {
    this.scoreVal.textContent = String(save.score);
    this.btnQuilt.textContent = `Quilt (${save.patches.length}/5)`;
    if (this.warmthVal) this.warmthVal.textContent = String(save.warmthStars ?? 0);
    if (this.featherVal) this.featherVal.textContent = `${save.feathers?.length ?? 0}/6`;
    this.renderQuilt(save.patches);
    this.renderPassport(save);
    this.renderLettersTab(save);
    this.renderAtticTab(save);
  }

  private renderPassport(save: SaveData): void {
    if (!this.passportGrid) return;
    this.passportGrid.innerHTML = '';
    const stamps = save.passportStamps ?? [];
    for (const s of PASSPORT_STAMPS) {
      const has = stamps.includes(s.chapterId);
      const card = document.createElement('div');
      card.className = `stamp-card${has ? ' stamped' : ''}`;
      card.innerHTML = `
        <div style="font-size:24px;margin-bottom:3px;">${has ? s.icon : '📜'}</div>
        <div style="font-family:'SpectralBold',serif;font-size:14px;color:${has ? '#ffd166' : '#aaa'};">${s.festival}</div>
        <div style="font-size:11px;opacity:0.8;">${s.region}</div>
        <div style="font-size:11px;color:${has ? '#ffeaa7' : '#888'};margin-top:3px;">${has ? `✓ ${s.moral}` : 'Not Stamped Yet'}</div>
      `;
      this.passportGrid.appendChild(card);
    }
  }

  private renderLettersTab(save: SaveData): void {
    if (!this.lettersList) return;
    this.lettersList.innerHTML = '';

    // Special permanent entry: Ba's Navratri Memory (Garba belongs to Navratri!)
    const navCard = document.createElement('div');
    navCard.style.cssText = 'border:1.5px solid #f6b93b;border-radius:12px;padding:12px 14px;background:rgba(240,147,43,0.16);';
    navCard.innerHTML = `
      <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#ffd166;">${BA_NAVRATRI_MEMORY.subtitle}</div>
      <div style="font-family:'SpectralBold',serif;font-size:17px;color:#fff5d6;margin:3px 0 6px;">🪔 ${BA_NAVRATRI_MEMORY.title}</div>
      <p style="margin:0 0 6px;font-size:13.5px;line-height:1.48;color:#fcf5e5;">${BA_NAVRATRI_MEMORY.story}</p>
      <div style="font-size:12px;color:#ffd166;">${BA_NAVRATRI_MEMORY.note}</div>
    `;
    this.lettersList.appendChild(navCard);

    const unlocked = save.unlockedLetters ?? [];
    for (const key of Object.keys(BA_LETTERS)) {
      const letter = BA_LETTERS[key];
      const has = unlocked.includes(letter.chapterId);
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(246,185,59,0.35);background:rgba(16,22,36,0.72);';
      row.innerHTML = `
        <div>
          <div style="font-family:'SpectralBold',serif;font-size:15px;color:${has ? '#ffd166' : '#9aa'};">${has ? '✉️ ' + letter.title : '🔒 Locked Letter — ' + letter.festival}</div>
          <div style="font-size:12px;opacity:0.8;">${letter.festival}</div>
        </div>
      `;
      if (has) {
        const btn = document.createElement('button');
        btn.className = 'btn btn-small';
        btn.type = 'button';
        btn.textContent = 'Read';
        btn.addEventListener('click', () => {
          this.modalQuilt.classList.add('hidden');
          this.showBaLetter(letter.chapterId, save, () => this.openQuilt());
        });
        row.appendChild(btn);
      }
      this.lettersList.appendChild(row);
    }
  }

  private renderAtticTab(save: SaveData): void {
    if (!this.atticContent) return;
    const count = save.feathers?.length ?? 0;
    if (count < 6 && !save.atticUnlocked) {
      this.atticContent.innerHTML = `
        <div style="padding:14px;border-radius:12px;border:1.5px dashed rgba(246,185,59,0.45);background:rgba(16,20,34,0.7);text-align:center;">
          <div style="font-size:28px;margin-bottom:6px;">🪶 ${count} / 6 Golden Memory Feathers</div>
          <p style="margin:0;font-size:14px;opacity:0.9;">Follow the mysterious thread of golden light in every chapter to discover all 6 hidden Memory Feathers and unlock the secret door to Ba's Attic.</p>
        </div>
      `;
    } else {
      this.atticContent.innerHTML = `
        <div style="padding:16px;border-radius:12px;border:2px solid #ffd166;background:linear-gradient(160deg,#fbf0d9,#f0dbb4);color:#3a2416;">
          <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#9c4a1a;">${BA_ATTIC_SECRET_LETTER.subtitle}</div>
          <h3 style="font-family:'SpectralBold',serif;font-size:21px;color:#5a2812;margin:4px 0 10px;">✨ ${BA_ATTIC_SECRET_LETTER.title}</h3>
          ${BA_ATTIC_SECRET_LETTER.body.map((p) => `<p style="font-family:'SpectralBold',serif;font-size:14.5px;line-height:1.55;margin:0 0 9px;">${p}</p>`).join('')}
        </div>
      `;
    }
  }

  public showMoralChoice(
    speaker: string,
    promptText: string,
    option0: string,
    option1: string,
    onPick: (idx: 0 | 1) => void,
  ): void {
    if (!this.modalChoice || !this.choiceSpeaker || !this.choicePrompt || !this.btnChoice0 || !this.btnChoice1) {
      onPick(0);
      return;
    }
    this.modalOpen = true;
    setTouchControls(null);
    this.setInteractPrompt(null);
    this.choiceSpeaker.textContent = speaker;
    this.choicePrompt.textContent = promptText;
    this.btnChoice0.textContent = option0;
    this.btnChoice1.textContent = option1;
    this.modalChoice.classList.remove('hidden');

    const pick = (idx: 0 | 1) => {
      this.modalChoice?.classList.add('hidden');
      this.modalOpen = false;
      onPick(idx);
    };
    this.btnChoice0.onclick = () => pick(0);
    this.btnChoice1.onclick = () => pick(1);
  }

  public showBaLetter(chapterId: ChapterId, save: SaveData, onContinue: () => void): void {
    const data = BA_LETTERS[chapterId];
    if (!data || !this.modalLetter) {
      onContinue();
      return;
    }
    this.modalOpen = true;
    setTouchControls(null);
    this.setInteractPrompt(null);

    const wasKind = save.moralChoices?.[chapterId] === 'kind';
    if (this.letterKicker) this.letterKicker.textContent = data.festival;
    if (this.letterTitle) this.letterTitle.textContent = data.title;
    if (this.letterSilhouette) this.letterSilhouette.innerHTML = data.silhouetteSvg;
    if (this.letterVoice) this.letterVoice.textContent = data.voiceLine;
    if (this.letterBody1) this.letterBody1.textContent = `${data.opening} ${data.childhoodStory}`;
    if (this.letterBody2) this.letterBody2.textContent = wasKind ? data.kindChoiceLine : data.defaultChoiceLine;
    if (this.letterClosing) this.letterClosing.textContent = data.closing;
    if (this.letterHook) this.letterHook.textContent = `✨ ${data.cliffhanger}`;

    this.modalLetter.classList.remove('hidden');
    if (this.btnLetterContinue) {
      this.btnLetterContinue.onclick = () => {
        this.modalLetter?.classList.add('hidden');
        this.modalOpen = false;
        if (this.titleScreen.classList.contains('hidden') && !this.dialogueOpen) {
          this.enableTouchControls();
        }
        onContinue();
      };
    }
  }

  public setObjective(text: string, counterLabel?: string, count?: number, total?: number): void {
    this.currentObjective = text;
    this.objectiveText.textContent = text;
    if (counterLabel && total !== undefined && count !== undefined) {
      this.collectiblePill.classList.remove('hidden');
      this.collectibleLabel.textContent = counterLabel;
      this.collectibleVal.textContent = `${count}/${total}`;
    } else {
      this.collectiblePill.classList.add('hidden');
    }
  }

  public setInteractPrompt(label: string | null): void {
    if (!label || this.dialogueOpen || this.modalOpen) {
      this.interactPrompt.classList.add('hidden');
      return;
    }
    this.interactLabel.textContent = label;
    this.interactPrompt.classList.remove('hidden');
  }

  public showDialogue(lines: DialogueLine[], onDone?: () => void): void {
    if (lines.length === 0) {
      onDone?.();
      return;
    }
    this.dialogueQueue = [...lines];
    this.dialogueCallback = onDone ?? null;
    this.dialogueOpen = true;
    this.setInteractPrompt(null);
    setTouchControls(null);
    this.renderCurrentDialogue();
  }

  private renderCurrentDialogue(): void {
    const line = this.dialogueQueue[0];
    if (!line) return;
    this.dialogueSpeaker.textContent = line.speaker;
    this.dialogueText.textContent = line.text;
    this.dialogueBox.classList.remove('hidden');
  }

  public advanceDialogue(): void {
    if (!this.dialogueOpen) return;
    this.dialogueQueue.shift();
    if (this.dialogueQueue.length > 0) {
      this.renderCurrentDialogue();
    } else {
      const cb = this.dialogueCallback;
      this.hideDialogue();
      cb?.();
    }
  }

  public hideDialogue(): void {
    this.dialogueQueue = [];
    this.dialogueCallback = null;
    this.dialogueOpen = false;
    this.dialogueBox.classList.add('hidden');
    if (this.titleScreen.classList.contains('hidden') && !this.modalOpen) {
      this.enableTouchControls();
    }
  }

  public showToast(msg: string, duration = 3.2): void {
    this.toastBanner.textContent = msg;
    this.toastBanner.classList.remove('hidden');
    this.toastTimer = duration;
  }

  public tick(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastBanner.classList.add('hidden');
      }
    }
  }

  public openChapterSelect(): void {
    this.modalOpen = true;
    setTouchControls(null);
    this.chapterListEl.innerHTML = '';
    for (const ch of CHAPTER_LIST) {
      const btn = document.createElement('button');
      btn.className = 'chapter-btn';
      btn.type = 'button';
      btn.innerHTML = `<strong>${ch.title}</strong><span>${ch.subtitle}</span>`;
      btn.addEventListener('click', () => {
        this.closeModals();
        this.callbacks.onSelectChapter(ch.id);
      });
      this.chapterListEl.appendChild(btn);
    }
    this.modalChapters.classList.remove('hidden');
  }

  public openQuilt(): void {
    this.modalOpen = true;
    setTouchControls(null);
    this.modalQuilt.classList.remove('hidden');
  }

  public renderQuilt(unlocked: PatchId[]): void {
    this.quiltGrid.innerHTML = '';
    for (const p of PATCHES) {
      const has = unlocked.includes(p.id);
      const tile = document.createElement('div');
      tile.className = `patch-tile${has ? ' unlocked' : ''}`;
      if (has) {
        tile.style.background = `linear-gradient(145deg, ${p.color}cc, rgba(20,24,38,0.88))`;
      }
      tile.innerHTML = `
        <div class="patch-icon">${has ? p.icon : '🧵'}</div>
        <div class="patch-name">${has ? p.name : 'Unstitched'}</div>
        <div class="patch-region">${p.festival} • ${p.region.split(',')[0]}</div>
      `;
      this.quiltGrid.appendChild(tile);
    }
    const unlockedCount = unlocked.length;
    if (unlockedCount === 0) {
      this.quiltSummary.textContent = 'Explore Old Ahmedabad during Uttarayan to stitch your first patch onto Ba\'s winter quilt.';
    } else if (unlockedCount < 5) {
      const latest = PATCHES.find((p) => p.id === unlocked[unlocked.length - 1]);
      this.quiltSummary.textContent = `${unlockedCount}/5 patches stitched. Latest memory (${latest?.name}): "${latest?.quote}"`;
    } else {
      this.quiltSummary.textContent = 'All 5 patches are stitched into Ba\'s winter quilt! Return to Ahmedabad for the Republic Day cultural exhibition.';
    }
  }

  public openPause(): void {
    this.modalOpen = true;
    setTouchControls(null);
    this.modalPause.classList.remove('hidden');
  }

  public closeModals(): void {
    this.modalOpen = false;
    this.modalChapters.classList.add('hidden');
    this.modalQuilt.classList.add('hidden');
    this.modalPause.classList.add('hidden');
    this.modalKolam.classList.add('hidden');
    this.modalChoice?.classList.add('hidden');
    this.modalLetter?.classList.add('hidden');
    if (this.titleScreen.classList.contains('hidden') && !this.dialogueOpen) {
      this.enableTouchControls();
    }
  }

  public showMinigameHud(html: string): void {
    this.minigameHud.innerHTML = html;
    this.minigameHud.classList.remove('hidden');
  }

  public getMinigameHudContainer(): HTMLElement {
    this.minigameHud.classList.remove('hidden');
    return this.minigameHud;
  }

  public hideMinigameHud(): void {
    this.minigameHud.classList.add('hidden');
    this.minigameHud.innerHTML = '';
  }

  public openKolamMinigame(onComplete: () => void, onDotLit: () => void): void {
    this.modalOpen = true;
    setTouchControls(null);
    this.kolamGrid.innerHTML = '';

    // 9 rice-flour pulli (dots) arranged in a 3x3 grid inside 280x280 board
    const coords: Array<[number, number]> = [
      [56, 56], [140, 56], [224, 56],
      [56, 140], [140, 140], [224, 140],
      [56, 224], [140, 224], [224, 224],
    ];
    const suggestedOrder = [4, 1, 5, 7, 3, 0, 2, 8, 6];
    const lit = new Set<number>();
    const tracePath: number[] = [];
    const buttons: HTMLButtonElement[] = [];
    let completed = false;
    let pointerDown = false;

    const renderSvg = () => {
      const parts: string[] = [];
      // Faint traditional Kolam guide diamond & lotus curves
      parts.push(
        `<path d="M 140 36 Q 210 70 244 140 Q 210 210 140 244 Q 70 210 36 140 Q 70 70 140 36 Z" fill="none" stroke="rgba(255,248,220,0.18)" stroke-width="2.5" stroke-dasharray="5 5"/>`,
        `<path d="M 56 56 Q 140 24 224 56 Q 256 140 224 224 Q 140 256 56 224 Q 24 140 56 56 Z" fill="none" stroke="rgba(255,209,102,0.16)" stroke-width="2" stroke-dasharray="4 6"/>`,
      );

      // Draw luminous rice-flour Kolam strokes connecting traced dots
      if (tracePath.length >= 2) {
        let d = `M ${coords[tracePath[0]][0]} ${coords[tracePath[0]][1]}`;
        for (let k = 1; k < tracePath.length; k++) {
          const [px, py] = coords[tracePath[k - 1]];
          const [cx, cy] = coords[tracePath[k]];
          const mx = (px + cx) * 0.5 + (140 - (px + cx) * 0.5) * 0.18;
          const my = (py + cy) * 0.5 + (140 - (py + cy) * 0.5) * 0.18;
          d += ` Q ${mx.toFixed(1)} ${my.toFixed(1)} ${cx} ${cy}`;
        }
        parts.push(
          `<path d="${d}" fill="none" stroke="#fffdf5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>`,
        );
      }

      // Draw glowing lotus petal halo around every lit dot
      for (const idx of lit) {
        const [x, y] = coords[idx];
        parts.push(
          `<circle cx="${x}" cy="${y}" r="31" fill="none" stroke="#ffd166" stroke-width="2.2" opacity="0.72"/>`,
        );
      }

      // On completion, illuminate the full symmetrical Pongal lotus Kolam!
      if (lit.size >= 9) {
        parts.push(
          `<path d="M 140 36 Q 210 70 244 140 Q 210 210 140 244 Q 70 210 36 140 Q 70 70 140 36 Z" fill="none" stroke="#fffdf5" stroke-width="4.5"/>`,
          `<path d="M 56 56 Q 140 24 224 56 Q 256 140 224 224 Q 140 256 56 224 Q 24 140 56 56 Z" fill="none" stroke="#ffd166" stroke-width="3.5"/>`,
        );
      }
      this.kolamSvg.innerHTML = parts.join('');
    };

    const updateGuidance = () => {
      this.kolamStatus.textContent =
        lit.size >= 9
          ? '9 / 9 — Pongal Kolam Complete!'
          : `${lit.size} / 9 dots connected — tap or drag across the dots`;
      const nextSuggested = suggestedOrder.find((n) => !lit.has(n));
      buttons.forEach((b, i) => {
        b.classList.toggle('lit', lit.has(i));
        b.classList.toggle('recommended', !lit.has(i) && i === nextSuggested);
      });
      renderSvg();
    };

    const lightDot = (i: number) => {
      if (completed || lit.has(i)) return;
      lit.add(i);
      tracePath.push(i);
      onDotLit();
      updateGuidance();
      if (lit.size >= 9) {
        completed = true;
        window.setTimeout(() => {
          this.closeModals();
          onComplete();
        }, 420);
      }
    };

    const hitTestBoard = (clientX: number, clientY: number) => {
      const rect = this.kolamBoard.getBoundingClientRect();
      const x = ((clientX - rect.left) / Math.max(1, rect.width)) * 280;
      const y = ((clientY - rect.top) / Math.max(1, rect.height)) * 280;
      for (let i = 0; i < coords.length; i++) {
        if (lit.has(i)) continue;
        const dx = x - coords[i][0];
        const dy = y - coords[i][1];
        if (dx * dx + dy * dy <= 34 * 34) {
          lightDot(i);
        }
      }
    };

    this.kolamBoard.onpointerdown = (e) => {
      e.preventDefault();
      pointerDown = true;
      hitTestBoard(e.clientX, e.clientY);
    };
    this.kolamBoard.onpointermove = (e) => {
      if (!pointerDown) return;
      hitTestBoard(e.clientX, e.clientY);
    };
    const endDrag = () => {
      pointerDown = false;
    };
    this.kolamBoard.onpointerup = endDrag;
    this.kolamBoard.onpointercancel = endDrag;
    this.kolamBoard.onpointerleave = endDrag;

    for (let i = 0; i < 9; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kolam-dot';
      btn.textContent = '✦';
      btn.style.left = `${coords[i][0]}px`;
      btn.style.top = `${coords[i][1]}px`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        lightDot(i);
      });
      buttons.push(btn);
      this.kolamGrid.appendChild(btn);
    }

    updateGuidance();
    this.modalKolam.classList.remove('hidden');
  }

  public showEndingSequence(
    slides: Array<{ kicker: string; title: string; text: string }>,
    onFinish: () => void,
  ): void {
    let idx = 0;
    this.modalOpen = true;
    setTouchControls(null);
    this.endingOverlay.classList.remove('hidden');

    const render = () => {
      const s = slides[idx];
      this.endingKicker.textContent = s.kicker;
      this.endingTitle.textContent = s.title;
      this.endingText.textContent = s.text;
      const isLast = idx === slides.length - 1;
      this.btnEndingNext.classList.toggle('hidden', isLast);
      this.btnEndingReplay.classList.toggle('hidden', !isLast);
    };

    this.btnEndingNext.onclick = () => {
      idx++;
      if (idx < slides.length) render();
    };
    this.btnEndingReplay.onclick = () => {
      this.hideEnding();
      onFinish();
    };

    render();
  }

  public hideEnding(): void {
    this.endingOverlay.classList.add('hidden');
    this.modalOpen = false;
  }
}
