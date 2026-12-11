// Hand-written database types matching supabase/migrations.
// Regenerate with: supabase gen types typescript --local > lib/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "admin" | "coach" | "student";
export type FileType = "pdf" | "docx" | "audio" | "other";
export type OrderStatus = "draft" | "pending" | "paid" | "cancelled";
export type OrderRequestStatus =
  | "submitted"
  | "awaiting_payment"
  | "paid"
  | "approved"
  | "cancelled";

type EmptyMap = { [_ in never]: never };

export type Database = {
  public: {
    Tables: {
      years: {
        Row: { id: string; year: number; is_active: boolean; created_at: string };
        Insert: { id?: string; year: number; is_active?: boolean; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["years"]["Insert"]>;
        Relationships: [];
      };
      subjects: {
        Row: { id: string; slug: string; name: string; sort_order: number };
        Insert: { id?: string; slug: string; name: string; sort_order?: number };
        Update: Partial<Database["public"]["Tables"]["subjects"]["Insert"]>;
        Relationships: [];
      };
      resource_types: {
        Row: { id: string; slug: string; name: string; sort_order: number };
        Insert: { id?: string; slug: string; name: string; sort_order?: number };
        Update: Partial<Database["public"]["Tables"]["resource_types"]["Insert"]>;
        Relationships: [];
      };
      schools: {
        Row: {
          id: string;
          name: string;
          slug: string;
          active_year_id: string | null;
          created_at: string;
          student_seats: number;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          active_year_id?: string | null;
          created_at?: string;
          student_seats?: number;
        };
        Update: Partial<Database["public"]["Tables"]["schools"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "schools_active_year_id_fkey";
            columns: ["active_year_id"];
            isOneToOne: false;
            referencedRelation: "years";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          school_id: string | null;
          role: UserRole;
          display_name: string | null;
          created_at: string;
          username: string | null;
          grade_level: string | null;
          active: boolean;
        };
        Insert: {
          id: string;
          school_id?: string | null;
          role: UserRole;
          display_name?: string | null;
          created_at?: string;
          username?: string | null;
          grade_level?: string | null;
          active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      materials: {
        Row: {
          id: string;
          year_id: string;
          subject_id: string;
          resource_type_id: string;
          title: string;
          description: string | null;
          is_headline: boolean;
          is_free_sample: boolean;
          product_code: string | null;
          release_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          year_id: string;
          subject_id: string;
          resource_type_id: string;
          title: string;
          description?: string | null;
          is_headline?: boolean;
          is_free_sample?: boolean;
          product_code?: string | null;
          release_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["materials"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "materials_year_id_fkey";
            columns: ["year_id"];
            isOneToOne: false;
            referencedRelation: "years";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "materials_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "materials_resource_type_id_fkey";
            columns: ["resource_type_id"];
            isOneToOne: false;
            referencedRelation: "resource_types";
            referencedColumns: ["id"];
          },
        ];
      };
      files: {
        Row: {
          id: string;
          material_id: string;
          filename: string;
          storage_path: string;
          file_type: FileType;
          sort_order: number;
          uploaded_at: string;
        };
        Insert: {
          id?: string;
          material_id: string;
          filename: string;
          storage_path: string;
          file_type: FileType;
          sort_order?: number;
          uploaded_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["files"]["Insert"]>;
        Relationships: [];
      };
      bundles: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          resource_type_ids: string[];
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          resource_type_ids?: string[];
        };
        Update: Partial<Database["public"]["Tables"]["bundles"]["Insert"]>;
        Relationships: [];
      };
      school_subscriptions: {
        Row: {
          id: string;
          school_id: string;
          bundle_id: string | null;
          year_id: string;
          custom_material_ids: string[];
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          bundle_id?: string | null;
          year_id: string;
          custom_material_ids?: string[];
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["school_subscriptions"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "school_subscriptions_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "school_subscriptions_bundle_id_fkey";
            columns: ["bundle_id"];
            isOneToOne: false;
            referencedRelation: "bundles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "school_subscriptions_year_id_fkey";
            columns: ["year_id"];
            isOneToOne: false;
            referencedRelation: "years";
            referencedColumns: ["id"];
          },
        ];
      };
      coach_student_permissions: {
        Row: {
          id: string;
          school_id: string;
          material_id: string;
          is_enabled: boolean;
          set_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          material_id: string;
          is_enabled?: boolean;
          set_by?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["coach_student_permissions"]["Insert"]>;
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          school_id: string;
          bundle_id: string;
          year_id: string;
          status: OrderStatus;
          stripe_session_id: string | null;
          amount_cents: number;
          created_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          school_id: string;
          bundle_id: string;
          year_id: string;
          status?: OrderStatus;
          stripe_session_id?: string | null;
          amount_cents?: number;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["orders"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "orders_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_bundle_id_fkey";
            columns: ["bundle_id"];
            isOneToOne: false;
            referencedRelation: "bundles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_year_id_fkey";
            columns: ["year_id"];
            isOneToOne: false;
            referencedRelation: "years";
            referencedColumns: ["id"];
          },
        ];
      };
      download_log: {
        Row: {
          id: string;
          profile_id: string | null;
          material_id: string | null;
          file_id: string | null;
          downloaded_at: string;
          school_id: string | null;
          stamped: boolean;
        };
        Insert: {
          id?: string;
          profile_id?: string | null;
          material_id?: string | null;
          file_id?: string | null;
          downloaded_at?: string;
          school_id?: string | null;
          stamped?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["download_log"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "download_log_material_id_fkey";
            columns: ["material_id"];
            isOneToOne: false;
            referencedRelation: "materials";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "download_log_file_id_fkey";
            columns: ["file_id"];
            isOneToOne: false;
            referencedRelation: "files";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "download_log_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
        ];
      };
      mail_lists: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["mail_lists"]["Insert"]>;
        Relationships: [];
      };
      order_form_items: {
        Row: {
          id: string;
          sku_code: string;
          year: string;
          name: string;
          description: string | null;
          category: "bundle" | "curriculum_booster" | "core_learning" | "flashcards";
          online_price_cents: number;
          cardstock_price_cents: number | null;
          cardstock_shipping_cents: number;
          sort_order: number;
          is_active: boolean;
          grants: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          sku_code: string;
          year: string;
          name: string;
          description?: string | null;
          category: "bundle" | "curriculum_booster" | "core_learning" | "flashcards";
          online_price_cents: number;
          cardstock_price_cents?: number | null;
          cardstock_shipping_cents?: number;
          sort_order?: number;
          is_active?: boolean;
          grants?: string[];
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["order_form_items"]["Insert"]>;
        Relationships: [];
      };
      order_requests: {
        Row: {
          id: string;
          coach_name: string;
          coach_school_email: string | null;
          coach_home_email: string | null;
          second_coach_name: string | null;
          second_coach_school_email: string | null;
          second_coach_home_email: string | null;
          school_name: string;
          phone: string | null;
          street: string | null;
          city: string | null;
          state: string | null;
          zip: string | null;
          payment_method: "check" | "po" | "credit_card" | null;
          line_items: Json;
          subtotal_cents: number;
          shipping_cents: number;
          tax_cents: number;
          card_fee_cents: number;
          total_cents: number;
          submitted_at: string;
          status: OrderRequestStatus;
          stripe_checkout_session_id: string | null;
          stripe_payment_intent_id: string | null;
          amount_paid_cents: number | null;
          paid_at: string | null;
          school_id: string | null;
          approved_at: string | null;
          approved_by: string | null;
          po_number: string | null;
          stripe_invoice_id: string | null;
          stripe_invoice_url: string | null;
          invoice_sent_at: string | null;
        };
        Insert: {
          id?: string;
          coach_name: string;
          coach_school_email?: string | null;
          coach_home_email?: string | null;
          second_coach_name?: string | null;
          second_coach_school_email?: string | null;
          second_coach_home_email?: string | null;
          school_name: string;
          phone?: string | null;
          street?: string | null;
          city?: string | null;
          state?: string | null;
          zip?: string | null;
          payment_method?: "check" | "po" | "credit_card" | null;
          line_items?: Json;
          subtotal_cents?: number;
          shipping_cents?: number;
          tax_cents?: number;
          card_fee_cents?: number;
          total_cents?: number;
          submitted_at?: string;
          status?: OrderRequestStatus;
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          amount_paid_cents?: number | null;
          paid_at?: string | null;
          school_id?: string | null;
          approved_at?: string | null;
          approved_by?: string | null;
          po_number?: string | null;
          stripe_invoice_id?: string | null;
          stripe_invoice_url?: string | null;
          invoice_sent_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["order_requests"]["Insert"]>;
        Relationships: [];
      };
      school_entitlements: {
        Row: {
          id: string;
          school_id: string;
          year_id: string;
          product_code: string;
          order_request_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          school_id: string;
          year_id: string;
          product_code: string;
          order_request_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["school_entitlements"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "school_entitlements_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "school_entitlements_year_id_fkey";
            columns: ["year_id"];
            isOneToOne: false;
            referencedRelation: "years";
            referencedColumns: ["id"];
          },
        ];
      };
      mail_list_members: {
        Row: {
          id: string;
          mail_list_id: string;
          email: string;
          school_id: string | null;
          subscribed_at: string;
          unsubscribed_at: string | null;
        };
        Insert: {
          id?: string;
          mail_list_id: string;
          email: string;
          school_id?: string | null;
          subscribed_at?: string;
          unsubscribed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["mail_list_members"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: EmptyMap;
    Functions: EmptyMap;
    Enums: EmptyMap;
    CompositeTypes: EmptyMap;
  };
};
