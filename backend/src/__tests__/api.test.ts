import fs from 'fs';
import path from 'path';
import { newDb } from 'pg-mem';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { setPool } from '../db/pool';
import { seedDatabase } from '../db/seed';

const app = createApp();

function stripCheckClauses(sql: string): string {
  let result = '';
  let i = 0;
  while (i < sql.length) {
    if (sql.slice(i, i + 6).toUpperCase() === 'CHECK ' || sql.slice(i, i + 6).toUpperCase() === 'CHECK(') {
      let j = i + 5;
      while (j < sql.length && sql[j] !== '(') j++;
      if (sql[j] === '(') {
        let depth = 0;
        while (j < sql.length) {
          if (sql[j] === '(') depth++;
          else if (sql[j] === ')') {
            depth--;
            if (depth === 0) {
              j++;
              break;
            }
          }
          j++;
        }
        i = j;
        continue;
      }
    }
    result += sql[i];
    i++;
  }
  return result;
}

describe('Store Rating Platform API', () => {
  let adminToken = '';
  let userToken = '';
  let ownerToken = '';
  let createdStoreId = 0;

  beforeAll(async () => {
    const memDb = newDb();
    const pgAdapter = memDb.adapters.createPg();
    const pool = new pgAdapter.Pool();
    setPool(pool);

    const rawSchema = fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf-8');
    const memSchema = stripCheckClauses(rawSchema);
    await pool.query(memSchema);
    await seedDatabase({ skipMigrations: true });
  });

  describe('Authentication & Form Validations', () => {
    it('rejects normal user signup when Name < 20 characters', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Short Name',
        email: 'short@example.com',
        address: '123 Main Street',
        password: 'Valid@123',
      });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('20 characters');
    });

    it('rejects signup when Password lacks uppercase or special character or length', async () => {
      const noUpper = await request(app).post('/api/auth/register').send({
        name: 'Valid Twenty Char Name!!',
        email: 'noupper@example.com',
        address: '123 Main Street',
        password: 'password@1',
      });
      expect(noUpper.status).toBe(400);

      const noSpecial = await request(app).post('/api/auth/register').send({
        name: 'Valid Twenty Char Name!!',
        email: 'nospecial@example.com',
        address: '123 Main Street',
        password: 'Password12',
      });
      expect(noSpecial.status).toBe(400);

      const tooLong = await request(app).post('/api/auth/register').send({
        name: 'Valid Twenty Char Name!!',
        email: 'toolong@example.com',
        address: '123 Main Street',
        password: 'Password@123456789',
      });
      expect(tooLong.status).toBe(400);
    });

    it('rejects signup when Address exceeds 400 characters or Email is invalid', async () => {
      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'Valid Twenty Char Name!!',
        email: 'not-an-email',
        address: '123 Main Street',
        password: 'Valid@123',
      });
      expect(badEmail.status).toBe(400);

      const longAddr = await request(app).post('/api/auth/register').send({
        name: 'Valid Twenty Char Name!!',
        email: 'validuser@example.com',
        address: 'A'.repeat(401),
        password: 'Valid@123',
      });
      expect(longAddr.status).toBe(400);
    });

    it('registers a normal user with valid data and allows login', async () => {
      const signupRes = await request(app).post('/api/auth/register').send({
        name: 'Christopher New Normal User',
        email: 'chris.new@example.com',
        address: '450 Maple Avenue, Suite 12, Boston, MA 02108',
        password: 'Chris@2026',
      });
      expect(signupRes.status).toBe(201);
      expect(signupRes.body.user.role).toBe('USER');
      expect(signupRes.body.token).toBeTruthy();
      userToken = signupRes.body.token;
    });

    it('logs in seeded admin, normal user, and store owner via single login endpoint', async () => {
      const adminRes = await request(app).post('/api/auth/login').send({
        email: 'admin@storerating.com',
        password: 'Admin@1234',
      });
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.user.role).toBe('ADMIN');
      adminToken = adminRes.body.token;

      const ownerRes = await request(app).post('/api/auth/login').send({
        email: 'owner.roasters@storerating.com',
        password: 'Owner@1234',
      });
      expect(ownerRes.status).toBe(200);
      expect(ownerRes.body.user.role).toBe('STORE_OWNER');
      ownerToken = ownerRes.body.token;
    });

    it('allows logged-in user to update password and login with new password', async () => {
      const updateRes = await request(app)
        .patch('/api/auth/password')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          currentPassword: 'Chris@2026',
          newPassword: 'ChrisNew@2026',
        });
      expect(updateRes.status).toBe(200);

      const loginNew = await request(app).post('/api/auth/login').send({
        email: 'chris.new@example.com',
        password: 'ChrisNew@2026',
      });
      expect(loginNew.status).toBe(200);
      userToken = loginNew.body.token;
    });
  });

  describe('Role-Based Access Control', () => {
    it('blocks normal users and store owners from admin routes', async () => {
      const resUser = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${userToken}`);
      expect(resUser.status).toBe(403);

      const resOwner = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(resOwner.status).toBe(403);
    });

    it('blocks normal users from store owner dashboard', async () => {
      const res = await request(app)
        .get('/api/store-owner/dashboard')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('System Administrator Flows', () => {
    it('returns dashboard totals (users, stores, ratings)', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.totalUsers).toBeGreaterThanOrEqual(6);
      expect(res.body.totalStores).toBeGreaterThanOrEqual(3);
      expect(res.body.totalRatings).toBeGreaterThanOrEqual(4);
    });

    it('creates a new admin user and a new store with owner', async () => {
      const createAdminRes = await request(app)
        .post('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Secondary System Administrator',
          email: 'admin2@storerating.com',
          password: 'AdminTwo@123',
          address: '200 Corporate Drive, Floor 3, Seattle, WA 98101',
          role: 'ADMIN',
        });
      expect(createAdminRes.status).toBe(201);
      expect(createAdminRes.body.user.role).toBe('ADMIN');

      const createStoreRes = await request(app)
        .post('/api/admin/stores')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Summit Artisan Bakery & Deli',
          email: 'contact@summitbakery.com',
          address: '330 Alpine Way, Boulder, CO 80302',
          ownerPassword: 'Summit@123',
        });
      expect(createStoreRes.status).toBe(201);
      createdStoreId = createStoreRes.body.store.id;
      expect(createdStoreId).toBeGreaterThan(0);
    });

    it('filters and sorts users and displays Store Owner rating in user details', async () => {
      const listRes = await request(app)
        .get('/api/admin/users?role=STORE_OWNER&sortBy=name&sortOrder=asc')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.users.length).toBeGreaterThanOrEqual(2);

      const roasterOwner = listRes.body.users.find(
        (u: { email: string }) => u.email === 'owner.roasters@storerating.com'
      );
      expect(roasterOwner).toBeTruthy();

      const detailRes = await request(app)
        .get(`/api/admin/users/${roasterOwner.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.user.storeRating).toBe(4.5);
    });

    it('filters and sorts stores list', async () => {
      const res = await request(app)
        .get('/api/admin/stores?name=Summit&sortBy=name&sortOrder=desc')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.stores.length).toBe(1);
      expect(res.body.stores[0].name).toBe('Summit Artisan Bakery & Deli');
    });
  });

  describe('Normal User Store Listing, Search, Rating & Modification', () => {
    it('searches stores by name and address and submits & modifies ratings', async () => {
      const searchRes = await request(app)
        .get('/api/stores?address=Boulder')
        .set('Authorization', `Bearer ${userToken}`);
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.stores.length).toBe(1);
      expect(searchRes.body.stores[0].userRating).toBeNull();

      const rateRes = await request(app)
        .post(`/api/stores/${createdStoreId}/rating`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ rating: 4 });
      expect(rateRes.status).toBe(200);
      expect(rateRes.body.rating).toBe(4);
      expect(rateRes.body.overallRating).toBe(4);

      const invalidRate = await request(app)
        .post(`/api/stores/${createdStoreId}/rating`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ rating: 6 });
      expect(invalidRate.status).toBe(400);

      const modifyRes = await request(app)
        .post(`/api/stores/${createdStoreId}/rating`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ rating: 5 });
      expect(modifyRes.status).toBe(200);
      expect(modifyRes.body.rating).toBe(5);
      expect(modifyRes.body.overallRating).toBe(5);

      const afterRes = await request(app)
        .get('/api/stores?name=Summit')
        .set('Authorization', `Bearer ${userToken}`);
      expect(afterRes.status).toBe(200);
      expect(afterRes.body.stores[0].userRating).toBe(5);
      expect(afterRes.body.stores[0].overallRating).toBe(5);
    });
  });

  describe('Store Owner Dashboard', () => {
    it('returns average rating and sorted list of rating users for their store', async () => {
      const res = await request(app)
        .get('/api/store-owner/dashboard?sortBy=rating&sortOrder=desc')
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.store.name).toBe('Pacific Northwest Coffee Roasters');
      expect(res.body.averageRating).toBe(4.5);
      expect(res.body.totalRatings).toBe(2);
      expect(res.body.ratings[0].rating).toBe(5);
      expect(res.body.ratings[1].rating).toBe(4);
    });
  });
});
