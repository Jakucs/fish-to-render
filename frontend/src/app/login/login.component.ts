import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthapiService } from '../shared/authapi.service';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  constructor(
    private builder: FormBuilder,
    private router: Router,
    private authapi: AuthapiService
  ) { }

  loggedIn = false;
  errorMessageFromBackend: string | null = null;
  loginForm!: FormGroup;
  showErrorCard = false;

  ngOnInit(): void {
    this.loginForm = this.builder.group({
      login: new FormControl(''),
      password: new FormControl('')
    });
    this.loggedIn = this.authapi.isLoggedIn();
  }

  login(): void {
    this.errorMessageFromBackend = null;
    this.showErrorCard = false;

    this.authapi.login(this.loginForm.value).subscribe({
      next: (res: any) => {
        if (!res?.data?.token) {
          this.errorMessageFromBackend = 'Az azonosítás nem sikerült. Ellenőrizd a belépési adatokat, majd próbáld újra.';
          this.showErrorCard = true;
          return;
        }

        const token = res.data.token;
        const role = res.data.role;
        localStorage.setItem('token', token);
        localStorage.setItem('userName', res.data.username);
        localStorage.setItem('userId', res.data.user_id.toString());
        localStorage.setItem('email', res.data.email);
        localStorage.setItem('role', role.toString());

        this.loggedIn = true;
        this.loginForm.reset();

        if (role === 1 || role === 2) {
          void this.router.navigate(['adminpage']).then(() => window.location.reload());
        } else {
          void this.router.navigate(['myads']).then(() => window.location.reload());
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Belépési hiba:', error);

        let message: string;
        if (error.status === 0) {
          message = 'Nem sikerült kapcsolódni a szerverhez. Ellenőrizd az internetkapcsolatot, majd próbáld újra.';
        } else if (error.status >= 500) {
          message = 'Szerverhiba történt a belépés közben. Próbáld meg később újra.';
        } else {
          let body: any = error.error;
          if (typeof body === 'string') {
            try {
              body = JSON.parse(body);
            } catch {
              body = null;
            }
          }

          if (Array.isArray(body?.errors)) {
            message = body.errors.filter((item: unknown) => typeof item === 'string').join('\n');
          } else if (body?.errors && typeof body.errors === 'object') {
            message = Object.values(body.errors)
              .flatMap((item: any) => Array.isArray(item) ? item : [item])
              .filter((item: unknown) => typeof item === 'string')
              .join('\n');
          } else if (typeof body?.errorMessage === 'string' && body.errorMessage.trim()) {
            message = body.errorMessage;
          } else if (typeof body?.message === 'string' && body.message.trim()) {
            message = body.message;
          } else if (error.status === 401) {
            message = 'Hibás felhasználónév/e-mail-cím vagy jelszó.';
          } else {
            message = `Nem sikerült belépni (hiba: ${error.status}). Próbáld újra.`;
          }
        }

        this.errorMessageFromBackend = message;
        this.showErrorCard = true;
      }
    });
  }

  navigateToRegister(): void {
    void this.router.navigate(['register']);
  }

  ngAfterViewInit(): void {
    const inputs = document.querySelectorAll('input');
    inputs.forEach(input => {
      input.addEventListener('focus', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  goToChangePassword(): void {
    void this.router.navigate(['change-password']);
  }
}
