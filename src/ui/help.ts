/** Resumo dos controles, em linhas curtas o bastante para a coluna do menu. */
export function controlsHelp(touch: boolean): string {
  if (touch) {
    return ['< >  andar', '^    pular', '†    atacar', '»    esquivar', '◊    aparar', '+    frasco', '⇄    trocar arma', 'v    descer', '☼    interagir'].join('\n');
  }
  return ['A D      andar', 'Espaço   pular', 'J        atacar', 'K        esquivar', 'L        aparar', 'F        frasco', 'Q        trocar arma', 'S+Espaço descer', 'E        interagir', 'Tab, N   menu e mapa'].join('\n');
}
