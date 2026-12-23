import * as Phaser from 'phaser';
import { addImage } from '../art/imagens';
import { audio } from '../audio/engine';
import { POWER_KEYS, type Controls } from '../input/Controls';
import { AMULET_ORDER, AMULET_SLOTS, AMULETS, FRAGMENT, MEMORIES, type AmuletId } from '../systems/Items';
import type { Progress } from '../systems/Progress';
import { DIFFICULTIES, DIFFICULTY_ORDER, setDifficulty } from '../systems/Difficulty';
import { POWER_ORDER, POWERS, type PowerId } from '../systems/Powers';
import { FRAGMENTS_KEY, FLASK_KEY } from '../systems/Progress';
import { WEAPON_ORDER, WEAPONS, type WeaponId } from '../systems/Weapons';
import { addControlsHelp } from './help';
import { addSlot, SLOT, type IconId } from './icons';
import { addFrame, addLayer, addRow, addText, addTitle, COLORS, isInside, lightRow, type Area } from './theme';

const TABS = ['Equipamento', 'Atributos', 'Itens', 'Memórias', 'Sistema'] as const;
type Tab = (typeof TABS)[number];

const TAB_ROW = { y: 5, height: 17 };
/** Começo e largura de cada aba, na ordem de `TABS`. */
const TAB_X = [[6, 72], [80, 58], [140, 40], [182, 58], [242, 50]];
const CLOSE = { x: 296, y: 4, width: 22, height: 20 };
const LEFT = { x: 6, y: 26, width: 162, height: 148 };
const RIGHT = { x: 172, y: 26, width: 142, height: 148 };
const INFO = { x: RIGHT.x + 11, y: RIGHT.y + 9, width: RIGHT.width - 22 };
const ROW = { x: LEFT.x + 9, y: LEFT.y + 9, width: LEFT.width - 18, height: 18.5 };
const ROWS = 7;
/** Grade de itens: na escolha de equipamento e na aba Itens. */
const CELL = 24;
const GRID_COLUMNS = 5;
/** Onde o Intocado pisa, no nicho do fundo. */
const FEET = { x: 88, y: 137 };

/** Algo que dá para escolher: uma linha, um espaço do corpo ou um quadradinho da grade. */
interface Entry {
  area: Area;
  look: 'linha' | 'espaco' | 'grade';
  /** Nome da linha, ou legenda do espaço. */
  label: string;
  value?: string;
  icon?: IconId;
  /** Destacada em dourado: em uso agora. */
  active?: boolean;
  /** Espaço que ainda não serve para nada. */
  asleep?: boolean;
  title: string;
  kind?: string;
  text: string;
  /** Números da arma, com os da outra quando há com o que comparar. */
  facts?: Fact[];
  /** Mostra os controles no lugar da explicação. */
  help?: boolean;
  choose?: () => void;
}

interface Fact {
  name: string;
  value: string;
  before?: string;
  better?: boolean;
}

type Row = Omit<Entry, 'area' | 'look'>;

/** Os espaços que abrem uma grade para trocar o que está neles. */
type Place = { type: 'arma' | 'amuleto' | 'poder'; index: number };

/** Lugar de cada espaço que se troca, na ordem de `buildBody`. */
const BODY_ORDER = { arma: [0, 1], poder: [2, 5], amuleto: [3, 4] };

export interface CharacterActions {
  equipWeapon(id: WeaponId): void;
  /** Vida e fôlego máximos podem mudar com os amuletos. */
  changed(): void;
  openMap(): void;
  quit(): void;
}

/** Ficha do personagem, aberta a qualquer momento: equipamento, atributos, itens, memórias e sistema. */
export class CharacterMenu {
  isOpen = false;
  private tab = 0;
  private selected = 0;
  /** Primeira linha à vista, quando a lista não cabe inteira. */
  private top = 0;
  private entries: Entry[] = [];
  /** O espaço que está sendo trocado, ou null fora da grade. */
  private picking: Place | null = null;
  private readonly layer: Phaser.GameObjects.Container;
  /** Tudo o que muda a cada passo; é refeito em `draw`. */
  private readonly content: Phaser.GameObjects.Container;
  private readonly tabs: { box: Phaser.GameObjects.NineSlice; label: Phaser.GameObjects.Text }[];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly progress: Progress,
    private readonly touch: boolean,
    private readonly actions: CharacterActions,
  ) {
    this.tabs = TABS.map((name, i) => {
      const [x, width] = TAB_X[i];
      return {
        box: addRow(scene, { ...TAB_ROW, x, width }),
        label: addText(scene, x + width / 2, TAB_ROW.y + TAB_ROW.height / 2 - 0.5, 10, COLORS.muted, name).setOrigin(0.5),
      };
    });
    this.content = scene.add.container(0, 0);
    this.layer = addLayer(scene, [
      addImage(scene, 0, 0, 'menu-fundo').setOrigin(0),
      ...this.tabs.flatMap((t) => [t.box, t.label]),
      addTitle(scene, CLOSE.x + 10, CLOSE.y + 9, 13, COLORS.muted, '×').setOrigin(0.5),
      this.content,
    ]);
  }

  open(): void {
    this.isOpen = true;
    this.selected = 0;
    this.picking = null;
    this.layer.setVisible(true);
    audio.play('menu');
    this.refresh();
  }

  update(controls: Controls): void {
    const { pressed, tap } = controls;
    if (pressed.has('menu') || isInside(CLOSE, tap)) {
      this.close();
      return;
    }
    if (pressed.has('dodge')) {
      if (this.picking) this.leavePicker();
      else this.close();
      return;
    }
    const tappedTab = TABS.findIndex((_, i) => isInside({ ...TAB_ROW, x: TAB_X[i][0], width: TAB_X[i][1] }, tap));
    // Os botões de ombro do controle, ou Q e F, passam de aba de qualquer lugar.
    const shoulder = Number(pressed.has('swap')) - Number(pressed.has('flask'));
    if (tappedTab >= 0 || shoulder !== 0) {
      this.openTab(tappedTab >= 0 ? tappedTab : this.tab + shoulder);
      return;
    }
    const tapped = this.entries.findIndex(({ area, look }, i) => (look !== 'linha' || this.isShown(i)) && isInside(area, tap));
    if (tapped >= 0) {
      const again = tapped === this.selected;
      this.selected = tapped;
      // Os espaços do corpo abrem na hora; no resto, a primeira batida mostra e a segunda usa.
      if (again || (this.entries[tapped].look === 'espaco' && this.entries[tapped].choose)) this.choose();
      else {
        audio.play('menu');
        this.draw();
      }
      return;
    }
    if (tap && this.picking && !isInside(RIGHT, tap)) {
      this.leavePicker();
      return;
    }
    const dx = Number(pressed.has('right')) - Number(pressed.has('left'));
    const dy = Number(pressed.has('down')) - Number(pressed.has('up'));
    if (dx !== 0 || dy !== 0) this.move(dx, dx === 0 ? dy : 0);
    else if (pressed.has('confirm')) this.choose();
  }

  private choose(): void {
    this.entries[this.selected]?.choose?.();
    if (this.isOpen) this.refresh();
  }

  /** Vai para o vizinho mais perto naquela direção. Sem vizinho dos lados, passa de aba. */
  private move(dx: number, dy: number): void {
    const from = this.entries[this.selected].area;
    let best = -1;
    let bestDistance = Infinity;
    this.entries.forEach(({ area }, i) => {
      const x = area.x + area.width / 2 - from.x - from.width / 2;
      const y = area.y + area.height / 2 - from.y - from.height / 2;
      const ahead = x * dx + y * dy;
      if (ahead < 1) return;
      const distance = ahead + Math.abs(x * dy + y * dx) * 2.5;
      if (distance < bestDistance) [best, bestDistance] = [i, distance];
    });
    if (best >= 0) this.selected = best;
    else if (dx !== 0 && !this.picking) {
      this.openTab(this.tab + dx);
      return;
    } else if (dy !== 0 && this.entries[0].look === 'linha') this.selected = dy > 0 ? 0 : this.entries.length - 1;
    else return;
    audio.play('menu');
    this.draw();
  }

  private openTab(tab: number): void {
    this.tab = Phaser.Math.Wrap(tab, 0, TABS.length);
    this.selected = 0;
    this.picking = null;
    audio.play('menu');
    this.refresh();
  }

  private leavePicker(): void {
    const place = this.picking!;
    this.picking = null;
    // Volta para o espaço de onde saiu.
    this.selected = BODY_ORDER[place.type][place.index];
    audio.play('menu');
    this.refresh();
  }

  private close(): void {
    this.isOpen = false;
    this.layer.setVisible(false);
    this.content.removeAll(true);
  }

  private refresh(): void {
    this.entries = this.picking ? this.buildPicker(this.picking) : this.build(TABS[this.tab]);
    this.selected = Phaser.Math.Clamp(this.selected, 0, this.entries.length - 1);
    this.draw();
  }

  private get useHint(): string {
    return this.touch ? 'Toque de novo' : 'Confirme';
  }

  // ---------------------------------------------------------------- Equipamento

  /** Os espaços em volta do corpo. Armas e um poder à esquerda, amuletos e outro à direita. */
  private buildBody(): Entry[] {
    const p = this.progress;
    const at = (x: number, line: number): Area => ({ x, y: LEFT.y + 6 + line * 41, width: SLOT, height: SLOT });
    const open = this.touch ? 'Toque no espaço para trocar.' : 'Confirme para trocar.';
    const weapon = (index: number, label: string): Entry => {
      const id = p.armed ? (index === 0 ? p.equipped : p.spare) : null;
      const canOpen = p.weapons.length > index;
      const base = { area: at(14, index), look: 'espaco' as const, label, choose: canOpen ? () => this.pick({ type: 'arma', index }) : undefined };
      if (!id) {
        const text = p.armed ? 'Uma segunda arma, para trocar no meio da luta.\n\nVocê ainda não achou outra.' : 'A Ferreira, na orla de Maceió, guarda três armas. Ela deixa você ficar com uma.';
        return { ...base, asleep: true, title: p.armed ? 'Reserva' : 'De mãos vazias', text };
      }
      return { ...base, icon: id, value: levelOf(p, id), title: WEAPONS[id].name, facts: weaponFacts(p, id), text: `${WEAPONS[id].trait}\n\n${WEAPONS[id].story}` };
    };
    const amulet = (index: number): Entry => {
      const id = p.wornAmulets[index];
      const base = { area: at(132, index), look: 'espaco' as const, label: 'Amuleto', choose: p.amulets.length ? () => this.pick({ type: 'amuleto', index }) : undefined };
      if (!id) return { ...base, asleep: !p.amulets.length, title: 'Sem amuleto', text: p.amulets.length ? `Dá para usar ${AMULET_SLOTS} de cada vez.\n\n${open}` : 'O Mercador vende alguns. Outros ficaram pelo caminho.' };
      return { ...base, icon: id, title: AMULETS[id].name, kind: 'Amuleto', text: `${AMULETS[id].effect}\n\n${AMULETS[id].story}` };
    };
    const power = (index: number): Entry => {
      const id = p.heldPowers[index];
      const base = { area: at(index === 0 ? 14 : 132, 2), look: 'espaco' as const, label: 'Poder', kind: 'Poder', choose: p.powers.length ? () => this.pick({ type: 'poder', index }) : undefined };
      if (!p.powers.length) return { ...base, icon: 'olho', asleep: true, title: 'Adormecido', text: 'Alguma coisa em você ainda não abriu os olhos.' };
      if (!id) return { ...base, title: 'Sem poder', text: `Dá para levar dois de cada vez.\n\n${open}` };
      return { ...base, icon: id, title: POWERS[id].name, kind: this.touch ? 'Poder' : `Poder, em ${POWER_KEYS[index]}`, text: `${POWERS[id].effect}\n\n${POWERS[id].story}` };
    };
    return [
      weapon(0, 'Na mão'),
      weapon(1, 'Reserva'),
      power(0),
      amulet(0),
      amulet(1),
      power(1),
      {
        area: { x: FEET.x - SLOT / 2, y: LEFT.y + 114, width: SLOT, height: SLOT },
        look: 'espaco',
        label: '',
        icon: 'frasco',
        value: `${p.maxFlasks}`,
        title: 'Frasco de Luz',
        kind: `${p.maxFlasks} por descanso`,
        text: `Lamparina pequena que você quebra para se recompor.\n\nCura: ${p.flaskHeal}\n\nEnche de novo no Candeeiro.`,
      },
    ];
  }

  private pick(place: Place): void {
    this.picking = place;
    audio.play('menu');
    const { equipped, spare, wornAmulets, heldPowers } = this.progress;
    const current = { arma: [equipped, spare], amuleto: wornAmulets, poder: heldPowers }[place.type][place.index];
    this.selected = Math.max(0, this.choicesFor(place).indexOf(current as never));
  }

  private choicesFor({ type }: Place): (WeaponId | AmuletId | PowerId)[] {
    const p = this.progress;
    if (type === 'poder') return POWER_ORDER.filter((id) => p.powers.includes(id));
    return type === 'arma' ? WEAPON_ORDER.filter((id) => p.weapons.includes(id)) : AMULET_ORDER.filter((id) => p.amulets.includes(id));
  }

  /** Grade com o que cabe no espaço escolhido, e a comparação com o que está nele. */
  private buildPicker(place: Place): Entry[] {
    const p = this.progress;
    return this.choicesFor(place).map((id, i): Entry => {
      const cell = { area: gridCell(INFO.x - 1, INFO.y - 3, i), look: 'grade' as const, label: '', icon: id };
      if (place.type === 'poder') {
        const power = id as PowerId;
        return {
          ...cell,
          active: p.heldPowers.includes(power),
          title: POWERS[power].name,
          text: `${POWERS[power].effect}\n\n${this.useHint} para ${p.heldPowers[place.index] === power ? 'tirar' : 'usar'}.`,
          choose: () => {
            p.placePower(power, place.index);
            audio.play('arma');
            this.actions.changed();
            this.leavePicker();
          },
        };
      }
      if (place.type === 'amuleto') {
        const amulet = AMULETS[id as AmuletId];
        const here = p.wornAmulets[place.index] === id;
        return {
          ...cell,
          active: p.wears(id as AmuletId),
          title: amulet.name,
          text: `${amulet.effect}\n${amulet.story}\n\n${this.useHint} para ${here ? 'tirar' : 'usar'}.`,
          choose: () => {
            p.placeAmulet(id as AmuletId, place.index);
            audio.play('arma');
            this.actions.changed();
            this.leavePicker();
          },
        };
      }
      const weapon = id as WeaponId;
      const current = place.index === 0 ? p.equipped : p.spare;
      return {
        ...cell,
        value: levelOf(p, weapon),
        active: weapon === p.equipped || weapon === p.spare,
        title: WEAPONS[weapon].name,
        facts: weaponFacts(p, weapon, current),
        text: WEAPONS[weapon].trait,
        choose: () => {
          if (weapon !== current) {
            // Pôr na reserva a arma da mão troca as duas de lugar.
            if (place.index === 0) this.actions.equipWeapon(weapon);
            else if (weapon === p.equipped) {
              if (p.spare) this.actions.equipWeapon(p.spare);
            } else {
              p.spare = weapon;
              this.actions.changed();
            }
            audio.play('arma');
          }
          this.leavePicker();
        },
      };
    });
  }

  // ---------------------------------------------------------------- As outras abas

  private build(tab: Tab): Entry[] {
    if (tab === 'Equipamento') return this.buildBody();
    const rows = this.rowsOf(tab);
    if (tab === 'Itens') return rows.map((row, i) => ({ ...row, area: gridCell(LEFT.x + 14, LEFT.y + 12, i, 27), look: 'grade' }));
    return rows.map((row, i) => ({ ...row, area: { ...ROW, y: ROW.y + i * ROW.height, height: ROW.height - 1 }, look: 'linha' }));
  }

  private rowsOf(tab: Exclude<Tab, 'Equipamento'>): Row[] {
    const p = this.progress;
    switch (tab) {
      case 'Atributos': {
        const { vigor, folego, forca, destreza } = p.points;
        const where = 'Suba num Candeeiro.';
        const scaling = (key: 'forca' | 'destreza') =>
          p.weapons
            .filter((id) => WEAPONS[id].scaling[key] > 0)
            .sort((a, b) => WEAPONS[b].scaling[key] - WEAPONS[a].scaling[key])
            .slice(0, 3)
            .map((id) => `${WEAPONS[id].name}: +${WEAPONS[id].scaling[key]} por ponto`)
            .join('\n') || 'Nenhuma das suas armas usa.';
        return [
          {
            label: 'Nível',
            value: `${p.level}`,
            title: 'Intocado',
            text: `Saudade: ${p.saudade}\nPróximo nível: ${p.nextLevelCost}\n\nVida: ${p.maxHealth}\nFôlego: ${p.maxStamina}\nDano: ${p.armed ? p.damage : 0}\nDefesa: ${Math.round((1 - p.damageTaken) * 100)}%`,
          },
          { label: 'Vigor', value: `${vigor}`, title: 'Vigor', text: `Aumenta a vida.\n\nVida: ${p.maxHealth}\n+15 por ponto\n\n${where}` },
          { label: 'Fôlego', value: `${folego}`, title: 'Fôlego', text: `Atacar, esquivar e aparar gastam fôlego.\n\nFôlego: ${p.maxStamina}\n+12 por ponto\n\n${where}` },
          { label: 'Força', value: `${forca}`, title: 'Força', text: `Dano das armas pesadas.\n\n${scaling('forca')}\n\n${where}` },
          { label: 'Destreza', value: `${destreza}`, title: 'Destreza', text: `Dano das armas leves e longas.\n\n${scaling('destreza')}\n\n${where}` },
        ];
      }
      case 'Itens': {
        const rows: Row[] = [
          { label: '', icon: 'frasco', value: `${p.maxFlasks}`, title: 'Frasco de Luz', text: `Lamparina pequena que você quebra para se recompor.\n\nCura: ${p.flaskHeal}\n\nEnche de novo no Candeeiro.` },
          { label: '', icon: 'fragmento', value: `${p.fragments}`, title: FRAGMENT.name, text: FRAGMENT.text },
        ];
        if (p.hasMap) {
          rows.push({
            label: '',
            icon: 'mapa',
            title: 'Mapa do Avesso',
            text: `Desenha sozinho as salas por onde você passa.\n\n${this.useHint} para abrir.${this.touch ? '' : ' Fora daqui, use N.'}`,
            choose: () => {
              this.close();
              this.actions.openMap();
            },
          });
        }
        if (p.doubleJump) rows.push({ label: '', icon: 'salto', title: 'Salto Duplo', text: 'Pule de novo no ar.\n\nArrancado do Vaqueiro de Couro Vivo.' });
        if (p.dive) rows.push({ label: '', icon: 'mergulho', title: 'Mergulho', text: 'Nade e respire na água funda. Cima e baixo escolhem a altura.\n\nA última coisa que a Carranca soltou.' });
        if (p.climb) rows.push({ label: '', icon: 'escalada', title: 'Escalada', text: 'No ar, ande contra uma parede para se agarrar. Pular sobe; pular para o outro lado salta. Gasta fôlego.\n\nO Coletor subia assim atrás dos sons.' });
        if (p.step) rows.push({ label: '', icon: 'passo', title: 'Passo Avesso', text: 'A esquiva vai mais longe, vale uma vez no ar e atravessa ataques e grades de sombra.\n\nA Guia já não sabia qual das duas dava o passo.' });
        for (const id of AMULET_ORDER.filter((a) => p.amulets.includes(a))) {
          rows.push({ label: '', icon: id, active: p.wears(id), title: AMULETS[id].name, kind: p.wears(id) ? 'Amuleto em uso' : 'Amuleto', text: `${AMULETS[id].effect}\n\n${AMULETS[id].story}` });
        }
        return rows;
      }
      case 'Memórias': {
        const found = p.memories.filter((key) => ![FLASK_KEY, FRAGMENTS_KEY].some((start) => key.startsWith(start)));
        const total = Object.keys(MEMORIES).length;
        if (found.length === 0) {
          return [{ label: 'Nenhuma ainda', title: `Memórias: 0 de ${total}`, text: 'Quem foi apagado deixou lembranças pelo caminho. Elas brilham em roxo.' }];
        }
        return found.map((key) => {
          const memory = MEMORIES[key] ?? { title: 'Lembrança gasta', text: 'O tempo levou as palavras.' };
          return { label: memory.title, title: memory.title, text: `${memory.text}\n\n${found.length} de ${total}` };
        });
      }
      case 'Sistema':
        return [
          { label: 'Continuar', title: 'Jogo pausado', text: 'O progresso é salvo sozinho, a cada descanso e a cada coisa que você acha.', choose: () => this.close() },
          {
            label: 'Som',
            value: audio.muted ? 'desligado' : 'ligado',
            title: 'Som',
            text: 'Liga ou desliga efeitos e música.',
            choose: () => {
              audio.toggleMute();
              this.actions.changed();
            },
          },
          {
            label: 'Dificuldade',
            value: DIFFICULTIES[p.difficulty].name,
            title: `Dificuldade: ${DIFFICULTIES[p.difficulty].name}`,
            text: `${DIFFICULTIES[p.difficulty].text}\n\n${this.useHint} para mudar. Vale na hora.`,
            choose: () => {
              p.difficulty = DIFFICULTY_ORDER[(DIFFICULTY_ORDER.indexOf(p.difficulty) + 1) % DIFFICULTY_ORDER.length];
              setDifficulty(p.difficulty);
              audio.play('menu');
              this.actions.changed();
            },
          },
          { label: 'Controles', title: 'Controles', text: '', help: true },
          {
            label: 'Tela inicial',
            title: 'Tela inicial',
            text: `Seu progresso fica salvo.\n\nAo continuar, você volta no último Candeeiro.\n\n${this.useHint} para sair.`,
            choose: () => {
              this.close();
              this.actions.quit();
            },
          },
        ];
    }
  }

  /** A lista rola, então só parte das linhas aparece. */
  private isShown(i: number): boolean {
    return i >= this.top && i < this.top + ROWS;
  }

  private draw(): void {
    const { scene, entries, content } = this;
    const add = (...parts: Phaser.GameObjects.GameObject[]) => content.add(parts);
    content.removeAll(true);
    this.tabs.forEach(({ box, label }, i) => {
      lightRow(box, i === this.tab);
      label.setColor(i === this.tab ? COLORS.gold : COLORS.muted);
    });
    const body = TABS[this.tab] === 'Equipamento';
    if (!body) add(addFrame(scene, LEFT));
    add(addFrame(scene, RIGHT));
    if (body) {
      this.drawBody();
      // Durante a troca, os espaços continuam à vista, com o que está sendo trocado aceso.
      if (this.picking) {
        const from = BODY_ORDER[this.picking.type][this.picking.index];
        this.buildBody().forEach((entry, i) => this.drawSlot(entry, i === from));
      }
    }

    if (entries[0].look === 'linha') {
      // A lista anda antes de a escolha chegar na ponta, para mostrar que há mais.
      this.top = Phaser.Math.Clamp(this.top, this.selected - ROWS + 2, this.selected - 1);
      this.top = Phaser.Math.Clamp(this.top, 0, Math.max(0, entries.length - ROWS));
      entries.forEach((entry, i) => {
        entry.area.y = ROW.y + (i - this.top) * ROW.height;
        if (this.isShown(i)) this.drawRow(entry, i === this.selected);
      });
      const { x, width, y } = ROW;
      if (this.top > 0) add(addText(scene, x + width / 2, y - 3, 7, COLORS.gold, '▲').setOrigin(0.5));
      if (this.top + ROWS < entries.length) add(addText(scene, x + width / 2, y + ROWS * ROW.height + 1, 7, COLORS.gold, '▼').setOrigin(0.5));
    } else entries.forEach((entry, i) => this.drawSlot(entry, i === this.selected));
    this.drawInfo(entries[this.selected]);
  }

  /** O Intocado em pé no nicho, segurando a arma da mão. */
  private drawBody(): void {
    const { scene, progress: p } = this;
    const hand = { x: FEET.x + 22, y: FEET.y - 40 };
    if (p.armed) {
      const { motion } = WEAPONS[p.equipped];
      this.content.add(addImage(scene, hand.x, hand.y, `grande-${p.equipped}`).setRotation(motion === 'tiro' ? -0.5 : -1.2));
    }
    // O quadro tem 6 pontos livres abaixo dos pés, no tamanho original.
    const figure = addImage(scene, FEET.x, FEET.y + 9, 'intocado-grande', 0).setOrigin(0.5, 1);
    this.content.addAt(figure, this.content.length - (p.armed ? 1 : 0));
    const line = (x: number, content: string, color: string, origin: number) => addText(scene, x, LEFT.y + 134, 9, color, content).setOrigin(origin, 0);
    this.content.add([line(12, `Nível ${p.level}`, COLORS.gold, 0), line(164, `◆ ${p.saudade}`, COLORS.saudade, 1)]);
  }

  private drawSlot({ area, look, icon, label, value, active, asleep }: Entry, selected: boolean): void {
    const { scene, content } = this;
    const { x, y, width } = area;
    const parts = addSlot(scene, x, y, icon ?? null, selected ? 'escolhido' : asleep ? 'adormecido' : 'comum', width);
    if (look === 'grade' && parts[1]) parts[1].setScale(0.4);
    content.add(parts);
    if (active) content.add(scene.add.rectangle(x + 5, y + 5, 4, 4, 0xffc65c).setAngle(45).setStrokeStyle(1, 0x040308));
    if (value) content.add(addText(scene, x + width - 3, y + width - 1, 9, COLORS.light, value).setOrigin(1, 1).setStroke('#0b0a12', 3));
    if (label) content.add(addText(scene, x + width / 2, y + width - 1, 8, selected ? COLORS.gold : COLORS.muted, label).setOrigin(0.5, 0));
  }

  private drawRow({ area, label, value, active }: Entry, selected: boolean): void {
    const { scene } = this;
    const box = addRow(scene, area);
    lightRow(box, selected);
    const middle = area.y + area.height / 2;
    this.content.add([
      box,
      addText(scene, area.x + 8, middle, 10.5, active || selected ? COLORS.gold : COLORS.plain, label).setOrigin(0, 0.5),
      addText(scene, area.x + area.width - 8, middle, 10.5, COLORS.saudade, value ?? '').setOrigin(1, 0.5),
    ]);
  }

  private drawInfo({ title, kind, text, facts, help, look }: Entry): void {
    const { scene } = this;
    let { y } = INFO;
    // Na troca, a grade ocupa o alto do painel.
    if (this.picking) y += Math.ceil(this.entries.length / GRID_COLUMNS) * CELL;
    const name = addTitle(scene, INFO.x, y, 10.5, COLORS.gold, title).setWordWrapWidth(INFO.width);
    this.content.add(name);
    y += name.height + 1;
    if (kind && look !== 'linha') {
      this.content.add(addText(scene, INFO.x, y, 9, COLORS.muted, kind));
      y += 12;
    }
    facts?.forEach(({ name, value, before, better }, i) => {
      const x = INFO.x + i * 42;
      const color = better === undefined ? COLORS.plain : better ? COLORS.good : COLORS.danger;
      this.content.add([addText(scene, x, y, 8, COLORS.muted, name), addText(scene, x, y + 9, 9.5, color, before ? `${before} → ${value}` : value)]);
    });
    if (facts) y += 22;
    if (help) this.content.add(addControlsHelp(scene, INFO.x, y + 2, this.touch));
    else this.content.add(addText(scene, INFO.x, y + 2, 9.5, COLORS.light, text).setWordWrapWidth(INFO.width).setLineSpacing(-1));
  }
}

function gridCell(x: number, y: number, i: number, side = CELL): Area {
  return { x: x + (i % GRID_COLUMNS) * side, y: y + Math.floor(i / GRID_COLUMNS) * side, width: side - 1, height: side - 1 };
}

function levelOf(p: Progress, id: WeaponId): string | undefined {
  return p.weaponLevels[id] ? `+${p.weaponLevels[id]}` : undefined;
}

/** Números da arma. Com `than`, traz também os da outra, para comparar. */
function weaponFacts(p: Progress, id: WeaponId, than: WeaponId | null = null): Fact[] {
  const facts = (w: WeaponId): [name: string, value: string, worth: number][] => {
    const { hits = 1, stamina, shot, reach } = WEAPONS[w];
    const damage = p.damageOf(w);
    return [
      ['Dano', hits > 1 ? `${damage} x${hits}` : `${damage}`, damage * hits],
      ['Fôlego', `${stamina}`, -stamina],
      ['Alcance', shot ? 'longe' : `${reach}`, shot ? 999 : reach],
    ];
  };
  const other = than && than !== id ? facts(than) : null;
  return facts(id).map(([name, value, worth], i) => {
    if (!other || other[i][2] === worth) return { name, value };
    return { name, value, before: other[i][1], better: worth > other[i][2] };
  });
}
