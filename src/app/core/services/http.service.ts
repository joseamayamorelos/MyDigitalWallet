import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { StorageService } from './storage.service';

const API_BASE = 'https://sendnotificationfirebase-production.up.railway.app';

@Injectable({ providedIn: 'root' })
export class HttpService {

  constructor(
    private http: HttpClient,
    private secureStorage: StorageService
  ) {}

  async login(): Promise<void> {
    const body = {
      email: 'jose.amayamorelos@unicolombo.edu.co',
      password: 'Jose123'
    };

    try {
      const res: any = await firstValueFrom(
        this.http.post(`${API_BASE}/user/login`, body)
      );

     
      let tokenValue = '';
      if (res?.data?.access_token) {
        tokenValue = res.data.access_token;
      } else if (res?.access_token) {
        tokenValue = res.access_token;
      } else if (typeof res === 'string' && res.startsWith('Bearer ')) {
        tokenValue = res;
      }

      const accessToken = tokenValue.replace('Bearer ', '').trim();
      
      if (accessToken) {
        await this.secureStorage.set('api_token', accessToken);
        console.log('Autenticación con Railway exitosa');
      } else {
        throw new Error('No se recibió un token de acceso válido');
      }
    } catch (error: any) {
      console.error('Error en login de Railway:', error);
      throw new Error(`Error de conexión con Railway: ${error.message || 'Credenciales incorrectas'}`);
    }
  }

  async sendNotification(payload: object): Promise<any> {
    let token = await this.secureStorage.get('api_token');

    // Forzamos un login fresco para asegurar que la sesión en Railway esté activa
    await this.login();
    token = await this.secureStorage.get('api_token');

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });

    try {
      // Enviamos el formato más simple posible según el profesor
      return await firstValueFrom(
        this.http.post(`${API_BASE}/notifications/`, payload, { headers })
      );
    } catch (error: any) {
      console.error('Error enviando notificación:', error);
      throw new Error(`Error servidor (Status ${error.status}): ${error.error?.message || error.message || 'Error Interno'}`);
    }
  }
}