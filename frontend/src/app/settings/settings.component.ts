import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthapiService } from '../shared/authapi.service';

@Component({
  selector: 'app-settings',
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.css'
})
export class SettingsComponent {
  currentPassword = '';
  newPassword = '';
  passwordConfirmation = '';
  errorMessage = '';
  successMessage = '';
  isSubmitting = false;

  constructor(private authApi: AuthapiService) {}

  changePassword(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.newPassword !== this.passwordConfirmation) {
      this.errorMessage = 'A két új jelszó nem egyezik.';
      return;
    }

    this.isSubmitting = true;
    this.authApi.changePassword(
      this.currentPassword,
      this.newPassword,
      this.passwordConfirmation
    ).subscribe({
      next: (response: any) => {
        this.successMessage = response.message || 'A jelszavad sikeresen megváltozott.';
        this.currentPassword = '';
        this.newPassword = '';
        this.passwordConfirmation = '';
        this.isSubmitting = false;
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 0) {
          this.errorMessage = 'Nem sikerült kapcsolódni a szerverhez. Ellenőrizd az internetkapcsolatot, majd próbáld újra.';
        } else if (error.status === 422) {
          this.errorMessage =
            error.error?.errors?.current_password?.[0] ||
            error.error?.errors?.password?.[0] ||
            error.error?.message ||
            'Ellenőrizd a megadott jelszavakat.';
        } else {
          this.errorMessage = error.error?.message || 'Nem sikerült megváltoztatni a jelszót. Próbáld újra később.';
        }
        this.isSubmitting = false;
      }
    });
  }
}
