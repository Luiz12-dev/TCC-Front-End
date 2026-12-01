import { Component, HostBinding, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  private authService = inject(AuthService);

  /**
   * Barra recolhida mostra so os icones (72px em vez de 260px).
   *
   * A tela de trabalho tem cerca de 1230px uteis, e a barra fixa comia um
   * quinto disso -- nas telas com tabela larga, como Agendamentos, faltava
   * espaco para o conteudo.
   *
   * O HostBinding poe a classe no proprio <app-sidebar>, entao a largura muda
   * no elemento que o flex do layout mede, sem o layout precisar saber disso.
   */
  @HostBinding('class.recolhida') recolhida = false;

  alternarRecolhida() {
    this.recolhida = !this.recolhida;
  }

  logout() {
    this.authService.logout();
  }
}
