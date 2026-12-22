import * as Phaser from 'phaser';
import { prepareWeapon, weaponFrame } from '../art/weaponArt';
import { FLASK, INTOCADO } from '../art/characterArt';
import { audio } from '../audio/engine';
import type { Controls } from '../input/Controls';
import { AMULET_ORDER, AMULET_SLOTS, AMULETS, FRAGMENT, MEMORIES } from '../systems/Items';
import type { Progress } from '../systems/Progress';
import { FLASK_KEY } from '../systems/Progress';
import { WEAPON_ORDER, WEAPONS, type WeaponId } from '../systems/Weapons';
import { controlsHelp } from './help';
import { addLayer, addPanel, addText, COLORS, isInside } from './theme';

const TABS = ['Atributos', 'Armas', 'Itens', 'Memórias', 'Sistema'] as const;
type Tab = (typeof TABS)[number];

const PANEL = { x: 6, y: 5, width: 308, height: 170 };
const TAB = { x: 10, y: 9, width: 56, height: 16 };
const CLOSE = { x: 292, y: 7, width: 20, height: 20 };
const ROW = { x: 12, y: 32, width: 138, height: 17 };
const ROWS = 8;
const INFO = { x: 160, y: 32, width: 146 };

interface Row {
  label: string;
  value?: string;
  title: string;
  text: string;
  /** Destacada em dourado: arma na mão, amuleto em uso. */
  active?: boolean;
  /** Desenho mostrado junto da explicação. */
  picture?: 'jogador' | 'frasco';
  weapon?: WeaponId;
  choose?: () => void;
}

export interface CharacterActions {
  equipWeapon(id: WeaponId): void;
  /** Vida e fôlego máximos podem mudar com os amuletos. */
  changed(): void;
  openMap(): void;
  quit(): void;
}

/** Ficha do personagem, aberta a qualquer momento: atributos, armas, itens, memórias e sistema. */
export class CharacterMenu {
  isOpen = false;
  private tab = 0;
  private selected = 0;
  /** Primeira linha à vista, quando a lista não cabe inteira. */
  private top = 0;
  private rows: Row[] = [];
  private readonly layer: Phaser.GameObjects.Container;
  private readonly tabs: { box: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text }[];
  private readonly lines: { box: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text; value: Phaser.GameObjects.Text }[];
  private readonly title: Phaser.GameObjects.Text;
  private readonly text: Phaser.GameObjects.Text;
  private readonly player: Phaser.GameObjects.Image;
  private readonly flask: Phaser.GameObjects.Image;
  private readonly weapon: Phaser.GameObjects.Image;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly progress: Progress,
    private readonly touch: boolean,
    private readonly actions: CharacterActions,
  ) {
    this.tabs = TABS.map((name, i) => {
      const x = TAB.x + i * TAB.width;
      return {
        box: scene.add.rectangle(x, TAB.y, TAB.width - 2, TAB.height, COLORS.row).setOrigin(0),
        label: addText(scene, x + TAB.width / 2 - 1, TAB.y + 3, 9, COLORS.muted, name).setOrigin(0.5, 0),
      };
    });
    this.lines = Array.from({ length: ROWS }, (_, i) => {
      const y = ROW.y + i * ROW.height;
      return {
        box: scene.add.rectangle(ROW.x, y, ROW.width, ROW.height - 2, COLORS.row).setOrigin(0),
        label: addText(scene, ROW.x + 5, y + 2, 10, COLORS.plain),
        value: addText(scene, ROW.x + ROW.width - 5, y + 2, 10, COLORS.saudade).setOrigin(1, 0),
      };
    });
    this.title = addText(scene, INFO.x, INFO.y, 11, COLORS.gold).setWordWrapWidth(INFO.width);
    this.text = addText(scene, INFO.x, INFO.y + 18, 9, COLORS.light).setWordWrapWidth(INFO.width);
    this.player = scene.add.image(272, 140, INTOCADO, 0).setScale(2);
    this.flask = scene.add.image(290, 150, FLASK, 0).setScale(2);
    this.weapon = scene.add.image(272, 116, FLASK, 0);
    this.layer = addLayer(scene, [
      ...addPanel(scene, PANEL, 0.85),
      ...this.tabs.flatMap((t) => [t.box, t.label]),
      addText(scene, CLOSE.x + 6, CLOSE.y + 1, 13, COLORS.muted, '×'),
      ...this.lines.flatMap((l) => [l.box, l.label, l.value]),
      this.title,
      this.text,
      this.player,
      this.flask,
      this.weapon,
    ]);
  }

  open(): void {
    this.isOpen = true;
    this.selected = 0;
    this.layer.setVisible(true);
    audio.play('menu');
    this.refresh();
  }

  update(controls: Controls): void {
    const { pressed, tap } = controls;
    if (pressed.has('menu') || pressed.has('dodge') || isInside(CLOSE, tap)) {
      this.close();
      return;
    }
    const tappedTab = TABS.findIndex((_, i) => isInside({ ...TAB, x: TAB.x + i * TAB.width }, tap));
    const side = Number(pressed.has('right')) - Number(pressed.has('left'));
    if (tappedTab >= 0 || side !== 0) {
      this.tab = tappedTab >= 0 ? tappedTab : Phaser.Math.Wrap(this.tab + side, 0, TABS.length);
      this.selected = 0;
      audio.play('menu');
      this.refresh();
      return;
    }
    const line = this.lines.findIndex((_, i) => i + this.top < this.rows.length && isInside({ ...ROW, y: ROW.y + i * ROW.height }, tap));
    const tapped = line < 0 ? -1 : line + this.top;
    const step = Number(pressed.has('down')) - Number(pressed.has('up'));
    if (step !== 0 || (tapped >= 0 && tapped !== this.selected)) {
      this.selected = tapped >= 0 ? tapped : Phaser.Math.Wrap(this.selected + step, 0, this.rows.length);
      audio.play('menu');
      this.draw();
      // No toque, a primeira batida mostra e a segunda usa.
      return;
    }
    if (tapped >= 0 || pressed.has('confirm')) {
      this.rows[this.selected]?.choose?.();
      if (this.isOpen) this.refresh();
    }
  }

  private close(): void {
    this.isOpen = false;
    this.layer.setVisible(false);
  }

  private refresh(): void {
    this.rows = this.build(TABS[this.tab]);
    this.selected = Phaser.Math.Clamp(this.selected, 0, this.rows.length - 1);
    this.draw();
  }

  private build(tab: Tab): Row[] {
    const p = this.progress;
    const use = this.touch ? 'Toque de novo' : 'Confirme';
    switch (tab) {
      case 'Atributos': {
        const { vigor, folego, forca, destreza } = p.points;
        const where = 'Suba de nível descansando num Candeeiro.';
        const scaling = (key: 'forca' | 'destreza') =>
          p.weapons
            .filter((id) => WEAPONS[id].scaling[key] > 0)
            .sort((a, b) => WEAPONS[b].scaling[key] - WEAPONS[a].scaling[key])
            .slice(0, 5)
            .map((id) => `${WEAPONS[id].name}: +${WEAPONS[id].scaling[key]} por ponto`)
            .join('\n') || 'Nenhuma das suas armas usa.';
        return [
          {
            label: 'Nível',
            value: `${p.level}`,
            title: 'Intocado',
            text: `Saudade: ${p.saudade}\nPróximo nível: ${p.nextLevelCost}\n\nVida: ${p.maxHealth}\nFôlego: ${p.maxStamina}\nDano: ${p.armed ? p.damage : 0}\nDefesa: ${Math.round((1 - p.damageTaken) * 100)}%`,
            picture: 'jogador',
          },
          { label: 'Vigor', value: `${vigor}`, title: 'Vigor', text: `Aumenta a vida.\n\nVida: ${p.maxHealth}\n+15 por ponto\n\n${where}` },
          { label: 'Fôlego', value: `${folego}`, title: 'Fôlego', text: `Atacar, esquivar e aparar gastam fôlego.\n\nFôlego: ${p.maxStamina}\n+12 por ponto\n\n${where}` },
          { label: 'Força', value: `${forca}`, title: 'Força', text: `Dano das armas pesadas.\n\n${scaling('forca')}\n\n${where}` },
          { label: 'Destreza', value: `${destreza}`, title: 'Destreza', text: `Dano das armas leves e longas.\n\n${scaling('destreza')}\n\n${where}` },
        ];
      }
      case 'Armas':
        if (!p.armed) return [{ label: 'De mãos vazias', title: 'De mãos vazias', text: 'A Ferreira, na orla de Maceió, guarda três armas. Ela deixa você ficar com uma.' }];
        return WEAPON_ORDER.filter((id) => p.weapons.includes(id)).map((id) => {
          const weapon = WEAPONS[id];
          const equipped = p.equipped === id;
          return {
            label: `${weapon.name}${p.weaponLevels[id] ? ` +${p.weaponLevels[id]}` : ''}`,
            value: equipped ? 'na mão' : `${p.damageOf(id)}`,
            active: equipped,
            title: weapon.name,
            weapon: id,
            text: `${weapon.story}\n\nDano: ${p.damageOf(id)}${weapon.hits ? ` x${weapon.hits}` : ''}\nFôlego: ${weapon.stamina}\nAlcance: ${weapon.shot ? 'longe' : weapon.reach}\n\n${weapon.trait}${equipped ? '' : `\n${use} para empunhar.`}`,
            choose: () => {
              if (equipped) return;
              this.actions.equipWeapon(id);
              audio.play('arma');
            },
          };
        });
      case 'Itens': {
        const rows: Row[] = [
          {
            label: 'Frasco de Luz',
            value: `${p.maxFlasks}`,
            title: 'Frasco de Luz',
            text: `Lamparina pequena que você quebra para se recompor.\n\nCura: ${p.flaskHeal}\n\nEnche de novo no Candeeiro.`,
            picture: 'frasco',
          },
          { label: 'Fragmentos', value: `${p.fragments}`, title: FRAGMENT.name, text: FRAGMENT.text },
        ];
        for (const id of AMULET_ORDER.filter((a) => p.amulets.includes(a))) {
          const worn = p.wornAmulets.includes(id);
          rows.push({
            label: AMULETS[id].name,
            value: worn ? '●' : '',
            active: worn,
            title: AMULETS[id].name,
            text: `${AMULETS[id].effect}\n\n${AMULETS[id].story}\n\n${use} para ${worn ? 'tirar' : 'usar'}. Em uso: ${p.wornAmulets.length} de ${AMULET_SLOTS}.`,
            choose: () => {
              audio.play(p.toggleAmulet(id) ? 'arma' : 'negado');
              this.actions.changed();
            },
          });
        }
        if (p.doubleJump) rows.push({ label: 'Salto Duplo', title: 'Salto Duplo', text: 'Pule de novo no ar.\n\nArrancado do Vaqueiro de Couro Vivo.' });
        if (p.dive) rows.push({ label: 'Mergulho', title: 'Mergulho', text: 'Nade e respire na água funda. Cima e baixo escolhem a altura.\n\nA última coisa que a Carranca soltou.' });
        if (p.hasMap) {
          rows.push({
            label: 'Mapa do Avesso',
            title: 'Mapa do Avesso',
            text: `Desenha sozinho as salas por onde você passa.\n\n${use} para abrir.${this.touch ? '' : ' Fora daqui, use N.'}`,
            choose: () => {
              this.close();
              this.actions.openMap();
            },
          });
        }
        return rows;
      }
      case 'Memórias': {
        const found = p.memories.filter((key) => !key.startsWith(FLASK_KEY));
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
          { label: 'Controles', title: 'Controles', text: controlsHelp(this.touch) },
          {
            label: 'Tela inicial',
            title: 'Tela inicial',
            text: `Seu progresso fica salvo.\n\nAo continuar, você volta no último Candeeiro.\n\n${use} para sair.`,
            choose: () => {
              this.close();
              this.actions.quit();
            },
          },
        ];
    }
  }

  private draw(): void {
    // A lista anda antes de a escolha chegar na ponta, para mostrar que há mais.
    this.top = Phaser.Math.Clamp(this.top, this.selected - ROWS + 2, this.selected - 1);
    this.top = Phaser.Math.Clamp(this.top, 0, Math.max(0, this.rows.length - ROWS));
    this.tabs.forEach(({ box, label }, i) => {
      box.setFillStyle(i === this.tab ? COLORS.selected : COLORS.row);
      label.setColor(i === this.tab ? COLORS.gold : COLORS.muted);
    });
    this.lines.forEach(({ box, label, value }, i) => {
      const row = this.rows[i + this.top];
      for (const part of [box, label, value]) part.setVisible(!!row);
      if (!row) return;
      box.setFillStyle(i + this.top === this.selected ? COLORS.selected : COLORS.row);
      label.setText(row.label).setColor(row.active ? COLORS.gold : COLORS.plain);
      value.setText(row.value ?? '').setColor(row.active ? COLORS.gold : COLORS.saudade);
    });
    const row = this.rows[this.selected];
    this.title.setText(row.title);
    this.text.setText(row.text).setY(INFO.y + this.title.height + 5);
    this.player.setVisible(row.picture === 'jogador');
    this.flask.setVisible(row.picture === 'frasco');
    this.weapon.setVisible(row.weapon !== undefined);
    if (row.weapon) this.weapon.setTexture(prepareWeapon(this.scene, row.weapon), weaponFrame(-Math.PI / 4));
  }
}
