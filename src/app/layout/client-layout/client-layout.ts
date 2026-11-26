import { Component, inject, OnInit, HostListener } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-client-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './client-layout.html',
  styleUrl: './client-layout.css'
})
export class ClientLayout implements OnInit {
  private authService = inject(AuthService);
  
  userName = '';
  userInitials = '';
  mobileMenuOpen = false;
  userMenuOpen = false;

  ngOnInit() {
    this.extractUserInfo();
  }

  private extractUserInfo() {
    const token = this.authService.getToken();
    if (!token) return;

    try {
      const dados = this.lerPayload(token);
      const nome: string = (dados?.username || dados?.name || dados?.sub || 'Cliente').trim();
      this.userName = nome;
      this.userInitials = this.iniciaisDe(nome);
    } catch {
      this.userName = 'Cliente';
      this.userInitials = 'CL';
    }
  }

  /**
   * Le os dados de dentro do token.
   *
   * O `atob` devolve cada byte como um caractere Latin-1. Em UTF-8 o "á"
   * ocupa dois bytes, entao "Luiz Otávio" aparecia na tela como
   * "Luiz OtÃ¡vio". Reinterpretar esses bytes com TextDecoder resolve os
   * acentos -- o nome sempre esteve certo no banco e no token; so a leitura
   * aqui estava errada.
   */
  private lerPayload(token: string): any {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const binario = atob(base64);
    const bytes = Uint8Array.from(binario, c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8').decode(bytes));
  }

  /**
   * Iniciais do nome, para o circulo do avatar.
   *
   * Um espaco sobrando no fim do nome gerava "LUNDEFINED": o cadastro gravou
   * "Luiz Otávio " e `"Luiz Otávio ".split(' ')` termina com uma string
   * vazia, cujo `[0]` e `undefined` -- que virou texto ao ser somado.
   * Descartar os pedacos vazios resolve na origem, e vale para qualquer
   * espaco a mais no meio do nome.
   */
  private iniciaisDe(nome: string): string {
    const partes = nome.split(/\s+/).filter(parte => parte.length > 0);
    if (partes.length === 0) return 'CL';
    if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  }

  toggleMobileMenu(event: Event) {
    event.stopPropagation();
    this.mobileMenuOpen = !this.mobileMenuOpen;
    this.userMenuOpen = false;
  }

  closeMobileMenu() {
    this.mobileMenuOpen = false;
  }
  
  toggleUserMenu(event: Event) {
    event.stopPropagation();
    this.userMenuOpen = !this.userMenuOpen;
    this.mobileMenuOpen = false;
  }

  @HostListener('document:click')
  onDocumentClick() {
    this.userMenuOpen = false;
  }

  @HostListener('window:resize')
  onResize() {
    if (window.innerWidth > 768) {
      this.mobileMenuOpen = false;
    }
  }

  logout() {
    this.authService.logout();
  }
}
