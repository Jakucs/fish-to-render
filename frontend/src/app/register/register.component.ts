import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors, ValidatorFn, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthapiService } from '../shared/authapi.service';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'] // <-- kis 's' a végén!
})
export class RegisterComponent {

  registerForm!: FormGroup;
  errorMessageFromBackend: string | null = null;
  showErrorCard: boolean = false;

  constructor(
    private builder: FormBuilder,
    private authapi: AuthapiService,
    private router: Router
  ) {}

  ngOnInit() {
    this.registerForm = this.builder.group({
      username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(20)]],
      email: ['', [Validators.required, Validators.email]],
      firstname: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(15)]],
      lastname: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(15)]],
      password: ['', [
        Validators.required,
        Validators.minLength(7),
        Validators.pattern(/[a-z]/), // kisbetű
        Validators.pattern(/[A-Z]/), // nagybetű
        Validators.pattern(/[0-9]/)  // szám
      ]],
      confirm_password: ['', Validators.required]
    }, { validators: this.passwordMatchValidator }); // 👈 saját validátor hozzáadva
  }

  // --- Jelszó egyezés ellenőrzése ---
  passwordMatchValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
    const pass = group.get('password')?.value;
    const confirm = group.get('confirm_password')?.value;
    return pass === confirm ? null : { notMatching: true };
  };

  register(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.errorMessageFromBackend = null;
    this.showErrorCard = false;

    this.authapi.register(this.registerForm.value).subscribe({
      next: (response: any) => {
        if (response?.success) {
          const email = this.registerForm.value.email;
          this.authapi.setEmail(email);
          void this.router.navigate(['successfulregister']);
          return;
        }

        this.errorMessageFromBackend =
          typeof response?.message === 'string' && response.message.trim()
            ? response.message
            : 'Nem sikerült a regisztráció. Próbáld meg újra.';
        this.showErrorCard = true;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Regisztrációs hiba:', error);

        const backendErrors = error.error?.errors as Record<string, string | string[]> | undefined;
        if (error.status === 422 && backendErrors) {
          const messages: string[] = [];

          Object.entries(backendErrors).forEach(([field, fieldErrors]) => {
            const fieldMessage = Array.isArray(fieldErrors) ? fieldErrors[0] : fieldErrors;
            if (typeof fieldMessage === 'string') {
              messages.push(fieldMessage);
              const control = this.registerForm.get(field);
              if (control) {
                control.setErrors({ ...control.errors, backend: fieldMessage });
                control.markAsTouched();
              }
            }
          });

          this.errorMessageFromBackend = messages.length
            ? messages.join('\n')
            : 'Ellenőrizd a megadott adatokat, majd próbáld újra.';
        } else if (error.status === 0) {
          this.errorMessageFromBackend =
            'Nem sikerült kapcsolódni a szerverhez. Ellenőrizd az internetkapcsolatot, majd próbáld újra.';
        } else if (error.status >= 500) {
          this.errorMessageFromBackend =
            'Szerverhiba történt a regisztráció közben. Próbáld meg később újra.';
        } else if (typeof error.error?.message === 'string' && error.error.message.trim()) {
          this.errorMessageFromBackend = error.error.message;
        } else {
          this.errorMessageFromBackend =
            `Nem sikerült a regisztráció (hiba: ${error.status}). Ellenőrizd az adatokat, majd próbáld újra.`;
        }

        this.showErrorCard = true;
      }
    });
  }

}
