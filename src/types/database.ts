export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type DbUserRole =
  | 'superadmin'
  | 'admin'
  | 'manager'
  | 'waiter'
  | 'kitchen'
  | 'cashier'
  | 'customer';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          first_name: string;
          last_name: string;
          phone: string | null;
          role: DbUserRole;
          wallet_balance: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['profiles']['Row']> & {
          id: string;
          email: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Row']>;
      };
      addresses: {
        Row: {
          id: string;
          user_id: string;
          label: string;
          line1: string;
          line2: string | null;
          city: string;
          postcode: string;
          is_default: boolean;
          latitude: number | null;
          longitude: number | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['addresses']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['addresses']['Row']>;
      };
      categories: {
        Row: {
          id: string;
          name: string;
          description: string;
          image: string;
          sort_order: number;
          subcategories: Json;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['categories']['Row']> & {
          name: string;
        };
        Update: Partial<Database['public']['Tables']['categories']['Row']>;
      };
      menu_items: {
        Row: {
          id: string;
          category_id: string;
          subcategory_id: string | null;
          name: string;
          description: string;
          image: string;
          base_price: number;
          sizes: Json;
          addons: Json;
          is_available: boolean;
          is_popular: boolean;
          is_featured: boolean;
          prep_time_minutes: number;
          tags: string[];
          discount_percent: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['menu_items']['Row']> & {
          category_id: string;
          name: string;
          base_price: number;
        };
        Update: Partial<Database['public']['Tables']['menu_items']['Row']>;
      };
      ingredients: {
        Row: {
          id: string;
          name: string;
          unit: string;
          unit_kind: 'weight' | 'piece' | 'volume';
          quantity: number;
          min_stock: number;
          expiry_date: string | null;
          supplier: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['ingredients']['Row']> & {
          name: string;
        };
        Update: Partial<Database['public']['Tables']['ingredients']['Row']>;
      };
      menu_item_ingredients: {
        Row: {
          id: string;
          menu_item_id: string;
          ingredient_id: string;
          quantity_per_serving: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          menu_item_id: string;
          ingredient_id: string;
          quantity_per_serving: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['menu_item_ingredients']['Row']>;
      };
      restaurant_tables: {
        Row: {
          id: string;
          number: number;
          seats: number;
          status: 'available' | 'occupied' | 'reserved' | 'cleaning';
          current_order_id: string | null;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['restaurant_tables']['Row']> & {
          number: number;
        };
        Update: Partial<Database['public']['Tables']['restaurant_tables']['Row']>;
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          user_id: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          type: 'dine-in' | 'takeaway' | 'delivery';
          status:
            | 'pending'
            | 'confirmed'
            | 'preparing'
            | 'ready'
            | 'out-for-delivery'
            | 'delivered'
            | 'completed'
            | 'cancelled';
          subtotal: number;
          tax: number;
          delivery_fee: number;
          discount: number;
          total: number;
          coupon_code: string | null;
          table_number: string | null;
          delivery_address: Json | null;
          notes: string | null;
          payment_method: 'card' | 'cash' | 'cod';
          payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
          stripe_payment_intent_id: string | null;
          assigned_waiter_id: string | null;
          priority: string;
          inventory_deducted: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['orders']['Row']> & {
          order_number: string;
          customer_name: string;
          customer_email: string;
          type: Database['public']['Tables']['orders']['Row']['type'];
          payment_method: Database['public']['Tables']['orders']['Row']['payment_method'];
        };
        Update: Partial<Database['public']['Tables']['orders']['Row']>;
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          menu_item_id: string | null;
          name: string;
          quantity: number;
          unit_price: number;
          size_name: string | null;
          addons: Json;
          notes: string | null;
          subtotal: number;
          adjustment: string;
          adjustment_note: string | null;
          original_subtotal: number | null;
        };
        Insert: Partial<Database['public']['Tables']['order_items']['Row']> & {
          order_id: string;
          name: string;
          quantity: number;
          unit_price: number;
          subtotal: number;
        };
        Update: Partial<Database['public']['Tables']['order_items']['Row']>;
      };
      order_status_events: {
        Row: {
          id: string;
          order_id: string;
          status: Database['public']['Tables']['orders']['Row']['status'];
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['order_status_events']['Row']> & {
          order_id: string;
          status: Database['public']['Tables']['orders']['Row']['status'];
        };
        Update: Partial<Database['public']['Tables']['order_status_events']['Row']>;
      };
      coupons: {
        Row: {
          id: string;
          code: string;
          description: string;
          discount_type: 'percentage' | 'fixed';
          discount_value: number;
          min_order_amount: number;
          max_uses: number;
          used_count: number;
          is_active: boolean;
          expires_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['coupons']['Row']> & {
          code: string;
          discount_type: 'percentage' | 'fixed';
          discount_value: number;
        };
        Update: Partial<Database['public']['Tables']['coupons']['Row']>;
      };
      coupon_redemptions: {
        Row: {
          id: string;
          coupon_id: string;
          order_id: string;
          user_id: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['coupon_redemptions']['Row']> & {
          coupon_id: string;
          order_id: string;
        };
        Update: Partial<Database['public']['Tables']['coupon_redemptions']['Row']>;
      };
      favorites: {
        Row: {
          user_id: string;
          menu_item_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          menu_item_id: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['favorites']['Row']>;
      };
      restaurant_settings: {
        Row: {
          id: number;
          name: string;
          tagline: string;
          email: string;
          support_email: string;
          phone: string;
          address: string;
          currency: string;
          currency_symbol: string;
          tax_rate: number;
          delivery_fee: number;
          free_delivery_threshold: number;
          max_preparing_orders: number | null;
          opening_hours: string;
          hero_eyebrow: string;
          hero_title: string;
          hero_subtitle: string;
          featured_title: string;
          featured_subtitle: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['restaurant_settings']['Row']>;
        Update: Partial<Database['public']['Tables']['restaurant_settings']['Row']>;
      };
      contact_messages: {
        Row: {
          id: string;
          name: string;
          email: string;
          subject: string;
          message: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          subject: string;
          message: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['contact_messages']['Row']>;
      };
    };
    Views: Record<string, never>;
    Functions: {
      next_order_number: { Args: Record<string, never>; Returns: string };
      auth_user_role: { Args: Record<string, never>; Returns: DbUserRole };
    };
    Enums: {
      user_role: DbUserRole;
    };
  };
}
