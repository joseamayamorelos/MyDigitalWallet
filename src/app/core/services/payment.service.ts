import { Injectable } from '@angular/core';
import { FirestoreService } from './firestore.service';
import { UserService } from './user.service';
import { faker } from '@faker-js/faker/locale/es';

export interface Transaction {
  id?: string;
  cardId: string;
  cardLast4: string;
  amount: number;
  description: string;
  merchant: string;
  category: string;
  status: 'success' | 'failed' | 'pending';
  date: any;
}

export interface FakeMerchant {
  name: string;
  amount: number;
  category: string;
}

@Injectable({ providedIn: 'root' })
export class PaymentService {

  constructor(
    private firestoreService: FirestoreService,
    private userService: UserService
  ) {}

  generateFakeMerchants(count = 6): FakeMerchant[] {
    const categoryMerchants: Record<string, () => string> = {
      'Comida': () => faker.helpers.arrayElement([
        'Restaurante El Portal', 'Pizzería Napolitana', 'Sushi Zen', 'Burger House',
        'Panadería La Espiga', 'Tacos El Guero', 'Café Central', 'Pastas de la Nonna'
      ]),
      'Transporte': () => faker.helpers.arrayElement([
        'Uber Drive', 'Didi Travel', 'InDrive Express', 'Taxi Satelital', 'Gasolinera Primax',
        'Peajes Nacionales', 'Mantenimiento Mecánico', 'Metro de la Ciudad'
      ]),
      'Servicios': () => faker.helpers.arrayElement([
        'Pago de Energía Enel', 'Agua y Alcantarillado', 'Internet Fibra Óptica', 'Suscripción Netflix',
        'Mantenimiento de Aire', 'Recarga Movistar', 'Seguro de Hogar', 'Disney Plus'
      ]),
      'Compras': () => faker.helpers.arrayElement([
        'Amazon Global', 'Mercado Libre', 'Supermercado Éxito', 'Tienda Falabella', 'Home Center',
        'ZARA Fashion', 'Apple Store', 'Nike Official'
      ]),
      'Salud': () => faker.helpers.arrayElement([
        'Farmacia San Pablo', 'Consultorio Médico', 'Óptica Visión', 'Gimnasio Smart',
        'Laboratorio Clínico', 'Seguro Médico Prepago', 'Dental Care', 'Suplementos Naturales'
      ]),
      'Ocio': () => faker.helpers.arrayElement([
        'Cine Planet', 'Teatro Municipal', 'Spotify Premium', 'PlayStation Store',
        'Xbox Game Pass', 'Parque de Diversiones', 'Entrada Concierto', 'Bolera Profesional'
      ]),
    };

    const categories = Object.keys(categoryMerchants);

    return Array.from({ length: count }, () => {
      const category = faker.helpers.arrayElement(categories);
      const nameFn = categoryMerchants[category];
      const name = nameFn ? nameFn() : faker.company.name();
      const amount = faker.number.int({ min: 10000, max: 450000 });
      return { name, amount, category };
    });
  }

  async processPayment(
    cardId: string,
    cardLast4: string,
    amount: number,
    description: string,
    merchant: string,
    category: string
  ): Promise<Transaction> {
    const uid = this.userService.getCurrentUid();
    if (!uid) throw new Error('Usuario no autenticado');

    const userData = await this.userService.getUserData();
    if (!userData) throw new Error('No se encontró el perfil del usuario');

    if (userData.balance < amount) {
      throw new Error('Saldo insuficiente');
    }

    const transaction: Omit<Transaction, 'id'> = {
      cardId,
      cardLast4,
      amount,
      description,
      merchant,
      category,
      status: 'success',
      date: new Date()
    };

    const txId      = await this.firestoreService.addDocument(`users/${uid}/transactions`, transaction);
    const newBalance = userData.balance - amount;
    await this.userService.updateBalance(newBalance);

    return { ...transaction, id: txId };
  }

  async getTransactions(): Promise<Transaction[]> {
    const uid = this.userService.getCurrentUid();
    if (!uid) return [];
    const txs = await this.firestoreService.getCollection(`users/${uid}/transactions`);
    return txs.sort((a, b) => b.date?.toMillis?.() - a.date?.toMillis?.() || 0);
  }
}