const db = require('./db');

const initDatabase = async () => {
  console.log('📦 Initializing Database Tables & Seed Data...');
  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    // 1. Users Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        firebase_uid VARCHAR(255),
        name VARCHAR(100),
        email VARCHAR(100) UNIQUE NOT NULL,
        mobile VARCHAR(20), -- Increased length for country codes
        password TEXT,
        role VARCHAR(20) DEFAULT 'user',
        photo_url TEXT,
        current_plan VARCHAR(50),
        current_balance NUMERIC(15, 2) DEFAULT 0,
        auth_provider VARCHAR(20) DEFAULT 'email',
        is_active BOOLEAN DEFAULT TRUE,
        is_deleted BOOLEAN DEFAULT FALSE,
        has_added_initial_credit BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP,
        reset_otp VARCHAR(6),
        otp_expiry TIMESTAMP,
        access_token TEXT,
        refresh_token TEXT,
        token_expiry TIMESTAMP,
        refresh_token_expiry TIMESTAMP,
        show_ads BOOLEAN DEFAULT TRUE
      );
    `);

    // --- INCREMENTAL UPDATES (Safe Column Addition) ---
    // Ensure 'show_ads' exists even if table was created earlier
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='show_ads') THEN
          ALTER TABLE users ADD COLUMN show_ads BOOLEAN DEFAULT TRUE;
        END IF;
      END $$;
    `);

    // 2. Categories Table (Aligned with your screenshot)
    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        icon TEXT,
        color VARCHAR(20),
        category_type VARCHAR(20), -- expense or income
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 3. Payment Modes Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS payment_modes (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) NOT NULL,
        icon TEXT
      );
    `);

    // 4. Wallet Transactions Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
        payment_mode_id INTEGER REFERENCES payment_modes(id) ON DELETE SET NULL,
        transaction_type VARCHAR(20) NOT NULL,
        amount NUMERIC(15, 2) NOT NULL,
        description TEXT,
        expense_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        opening_balance NUMERIC(15, 2),
        closing_balance NUMERIC(15, 2),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 5. App Config Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS app_config (
        id SERIAL PRIMARY KEY,
        key_name VARCHAR(50) UNIQUE NOT NULL,
        value TEXT NOT NULL
      );
    `);

    // --- SEED DATA LOGIC ---

    // Seed Categories if table is empty
    const catCheck = await client.query('SELECT COUNT(*) FROM categories');
    if (parseInt(catCheck.rows[0].count) === 0) {
      console.log('🌱 Seeding default categories...');
      const categoryData = [
        ['Food', 'restaurant', '#22C55E', 'expense'],
        ['Travel', 'car', '#3B82F6', 'expense'],
        ['Shopping', 'shopping_bag', '#EC4899', 'expense'],
        ['Bills', 'receipt', '#F59E0B', 'expense'],
        ['Health', 'heart', '#EF4444', 'expense'],
        ['Entertainment', 'tv', '#8B5CF6', 'expense'],
        ['Recharge', 'smartphone', '#14B8A6', 'expense'],
        ['Salary', 'account_balance_wallet', '#2E7D32', 'income'],
        ['Business', 'business_center', '#1565C0', 'income'],
        ['Freelance', 'work', '#00838F', 'income'],
        ['Bonus', 'redeem', '#C62828', 'income'],
        ['Investment', 'trending_up', '#2E7D32', 'income']
      ];
      for (const cat of categoryData) {
        await client.query(
          'INSERT INTO categories (name, icon, color, category_type) VALUES ($1, $2, $3, $4)',
          cat
        );
      }
    }

    // Seed Payment Modes if table is empty
    const pmCheck = await client.query('SELECT COUNT(*) FROM payment_modes');
    if (parseInt(pmCheck.rows[0].count) === 0) {
      console.log('🌱 Seeding default payment modes...');
      const pmData = [['Cash', 'money'], ['Online', 'account_balance'], ['Card', 'credit_card']];
      for (const pm of pmData) {
        await client.query('INSERT INTO payment_modes (name, icon) VALUES ($1, $2)', pm);
      }
    }

    // Default Ads Config
    await client.query(`
      INSERT INTO app_config (key_name, value) VALUES ('is_show_ads', 'true') ON CONFLICT DO NOTHING;
      INSERT INTO app_config (key_name, value) VALUES ('ads_config_json', '{}') ON CONFLICT DO NOTHING;
    `);

    // ==========================================
    // APP 2 (v2) DATABASE INITIALIZATION
    // ==========================================

    // 1. Users V2 Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users_v2 (
        id SERIAL PRIMARY KEY,
        firebase_uid VARCHAR(255),
        name VARCHAR(100),
        email VARCHAR(100) UNIQUE NOT NULL,
        mobile VARCHAR(20),
        password TEXT,
        role VARCHAR(20) DEFAULT 'user',
        photo_url TEXT,
        current_plan VARCHAR(50),
        current_balance NUMERIC(15, 2) DEFAULT 0,
        auth_provider VARCHAR(20) DEFAULT 'email',
        is_active BOOLEAN DEFAULT TRUE,
        is_deleted BOOLEAN DEFAULT FALSE,
        has_added_initial_credit BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP,
        reset_otp VARCHAR(6),
        otp_expiry TIMESTAMP,
        access_token TEXT,
        refresh_token TEXT,
        token_expiry TIMESTAMP,
        refresh_token_expiry TIMESTAMP,
        show_ads BOOLEAN DEFAULT TRUE
      );
    `);

    // Ensure 'show_ads' exists in users_v2 if created earlier
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users_v2' AND column_name='show_ads') THEN
          ALTER TABLE users_v2 ADD COLUMN show_ads BOOLEAN DEFAULT TRUE;
        END IF;
      END $$;
    `);

    // 2. Categories V2 Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS categories_v2 (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users_v2(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        icon TEXT,
        color VARCHAR(20),
        category_type VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Ensure 'user_id' exists in categories_v2 if created earlier
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'categories_v2' AND column_name = 'user_id'
        ) THEN
          ALTER TABLE categories_v2 ADD COLUMN user_id INT REFERENCES users_v2(id) ON DELETE CASCADE;
        END IF;
      END $$;
    `);

    // 3. Payment Modes V2 Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS payment_modes_v2 (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) NOT NULL,
        icon TEXT
      );
    `);

    // 4. Wallet Transactions V2 Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS wallet_transactions_v2 (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users_v2(id) ON DELETE CASCADE,
        category_id INTEGER REFERENCES categories_v2(id) ON DELETE SET NULL,
        payment_mode_id INTEGER REFERENCES payment_modes_v2(id) ON DELETE SET NULL,
        transaction_type VARCHAR(20) NOT NULL,
        amount NUMERIC(15, 2) NOT NULL,
        description TEXT,
        expense_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        opening_balance NUMERIC(15, 2),
        closing_balance NUMERIC(15, 2),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 5. App Config V2 Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS app_config_v2 (
        id SERIAL PRIMARY KEY,
        key_name VARCHAR(50) UNIQUE NOT NULL,
        value TEXT NOT NULL
      );
    `);

    // 6. Budgets V2 Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS budgets_v2 (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users_v2(id) ON DELETE CASCADE,
        amount NUMERIC(15, 2) NOT NULL,
        month INT NOT NULL,
        year INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, month, year)
      );
    `);

    // 7. Goals V2 Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS goals_v2 (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users_v2(id) ON DELETE CASCADE,
        title VARCHAR(100) NOT NULL,
        target_amount NUMERIC(15, 2) NOT NULL,
        saved_amount NUMERIC(15, 2) DEFAULT 0.00,
        target_date DATE,
        status VARCHAR(20) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // --- SEED DATA LOGIC FOR V2 ---

    // Seed Categories v2 (Standard default categories with user_id = NULL)
    console.log('🌱 Seeding standard categories for App 2 (v2)...');
    const categoryData = [
      // Expense Categories (15)
      ['Food', 'restaurant', '#22C55E', 'expense'],
      ['Grocery', 'local_grocery_store', '#10B981', 'expense'],
      ['Fuel / Petrol', 'local_gas_station', '#F97316', 'expense'],
      ['Travel', 'car', '#3B82F6', 'expense'],
      ['Shopping', 'shopping_bag', '#EC4899', 'expense'],
      ['Bills & Utilities', 'receipt', '#F59E0B', 'expense'],
      ['Rent / Housing', 'home', '#6366F1', 'expense'],
      ['Health & Medical', 'heart', '#EF4444', 'expense'],
      ['Education', 'school', '#8B5CF6', 'expense'],
      ['Recharge', 'smartphone', '#14B8A6', 'expense'],
      ['Entertainment', 'tv', '#A855F7', 'expense'],
      ['EMI & Loan', 'account_balance', '#64748B', 'expense'],
      ['Personal Care', 'content_cut', '#F43F5E', 'expense'],
      ['Gift & Donation', 'card_giftcard', '#E11D48', 'expense'],
      ['Other Expense', 'more_horiz', '#94A3B8', 'expense'],

      // Income Categories (8)
      ['Salary', 'account_balance_wallet', '#2E7D32', 'income'],
      ['Business', 'business_center', '#1565C0', 'income'],
      ['Freelance', 'work', '#00838F', 'income'],
      ['Bonus', 'redeem', '#C62828', 'income'],
      ['Investment & Dividends', 'trending_up', '#059669', 'income'],
      ['Rental Income', 'home_work', '#7C3AED', 'income'],
      ['Cashback & Rewards', 'savings', '#D97706', 'income'],
      ['Other Income', 'add_circle_outline', '#475569', 'income']
    ];

    for (const cat of categoryData) {
      const exists = await client.query(
        'SELECT 1 FROM categories_v2 WHERE name = $1 AND user_id IS NULL',
        [cat[0]]
      );
      if (exists.rows.length === 0) {
        await client.query(
          'INSERT INTO categories_v2 (name, icon, color, category_type, user_id) VALUES ($1, $2, $3, $4, NULL)',
          cat
        );
      }
    }

    // Seed Payment Modes v2 if table is empty
    const pmCheckV2 = await client.query('SELECT COUNT(*) FROM payment_modes_v2');
    if (parseInt(pmCheckV2.rows[0].count) === 0) {
      console.log('🌱 Seeding default payment modes for App 2 (v2)...');
      const pmData = [['Cash', 'money'], ['Online', 'account_balance'], ['Card', 'credit_card']];
      for (const pm of pmData) {
        await client.query('INSERT INTO payment_modes_v2 (name, icon) VALUES ($1, $2)', pm);
      }
    }

    // Default Ads Config for v2
    await client.query(`
      INSERT INTO app_config_v2 (key_name, value) VALUES ('is_show_ads', 'true') ON CONFLICT DO NOTHING;
      INSERT INTO app_config_v2 (key_name, value) VALUES ('ads_config_json', '{}') ON CONFLICT DO NOTHING;
    `);

    await client.query('COMMIT');
    console.log('✅ All Database Tables and Data verified successfully.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error during Database Initialization:', error.message);
  } finally {
    client.release();
  }
};

module.exports = initDatabase;
