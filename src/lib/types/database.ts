export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      bundle_items: {
        Row: {
          bundle_id: string
          condition: string
          created_at: string
          id: string
          individual_price_ngn: number
          is_sold: boolean
          listing_id: string | null
          photo_storage_path: string | null
          photo_url: string | null
          position: number
          title: string
        }
        ComputedFields: never
        Insert: {
          bundle_id: string
          condition?: string
          created_at?: string
          id?: string
          individual_price_ngn: number
          is_sold?: boolean
          listing_id?: string | null
          photo_storage_path?: string | null
          photo_url?: string | null
          position?: number
          title: string
        }
        Update: {
          bundle_id?: string
          condition?: string
          created_at?: string
          id?: string
          individual_price_ngn?: number
          is_sold?: boolean
          listing_id?: string | null
          photo_storage_path?: string | null
          photo_url?: string | null
          position?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_items_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      bundles: {
        Row: {
          bundle_price_ngn: number
          campus_id: string
          created_at: string
          description: string
          expires_at: string
          hostel_or_area: string
          id: string
          is_demo: boolean
          move_out_date: string | null
          seller_id: string
          short_code: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bundle_price_ngn: number
          campus_id: string
          created_at?: string
          description: string
          expires_at?: string
          hostel_or_area?: string
          id?: string
          is_demo?: boolean
          move_out_date?: string | null
          seller_id: string
          short_code: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          bundle_price_ngn?: number
          campus_id?: string
          created_at?: string
          description?: string
          expires_at?: string
          hostel_or_area?: string
          id?: string
          is_demo?: boolean
          move_out_date?: string | null
          seller_id?: string
          short_code?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundles_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundles_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      campuses: {
        Row: {
          areas: string[]
          city: string
          country: string
          created_at: string
          currency: string
          id: string
          is_active: boolean
          name: string
          short_name: string
          slug: string
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          areas?: string[]
          city: string
          country?: string
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          name: string
          short_name: string
          slug: string
          state: string
          updated_at?: string
        }
        Update: {
          areas?: string[]
          city?: string
          country?: string
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          name?: string
          short_name?: string
          slug?: string
          state?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      category_follows: {
        Row: {
          campus_id: string
          category_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campus_id: string
          category_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          campus_id?: string
          category_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_follows_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_follows_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_follows_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_secrets: {
        Row: {
          buyer_id: string
          created_at: string
          deal_id: string
          plain_code: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          deal_id: string
          plain_code: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          deal_id?: string
          plain_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_secrets_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_secrets_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: true
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deals: {
        Row: {
          agreed_price_ngn: number
          bundle_id: string | null
          buyer_id: string
          code_hash: string
          completed_at: string | null
          created_at: string
          expires_at: string
          id: string
          item_title: string
          listing_id: string | null
          offer_id: string | null
          request_id: string | null
          seller_id: string
          status: string
          updated_at: string
          verify_attempts: number
        }
        ComputedFields: never
        Insert: {
          agreed_price_ngn: number
          bundle_id?: string | null
          buyer_id: string
          code_hash: string
          completed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          item_title: string
          listing_id?: string | null
          offer_id?: string | null
          request_id?: string | null
          seller_id: string
          status?: string
          updated_at?: string
          verify_attempts?: number
        }
        Update: {
          agreed_price_ngn?: number
          bundle_id?: string | null
          buyer_id?: string
          code_hash?: string
          completed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          item_title?: string
          listing_id?: string | null
          offer_id?: string | null
          request_id?: string | null
          seller_id?: string
          status?: string
          updated_at?: string
          verify_attempts?: number
        }
        Relationships: [
          {
            foreignKeyName: "deals_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "request_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_boosts: {
        Row: {
          amount_kobo: number
          created_at: string
          currency: string
          ends_at: string | null
          id: string
          listing_id: string
          provider: string
          provider_payload: NonNullable<Json>
          reference: string
          starts_at: string | null
          status: string
          tier: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          created_at?: string
          currency?: string
          ends_at?: string | null
          id?: string
          listing_id: string
          provider?: string
          provider_payload?: NonNullable<Json>
          reference: string
          starts_at?: string | null
          status?: string
          tier: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_kobo?: number
          created_at?: string
          currency?: string
          ends_at?: string | null
          id?: string
          listing_id?: string
          provider?: string
          provider_payload?: NonNullable<Json>
          reference?: string
          starts_at?: string | null
          status?: string
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_boosts_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_boosts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_images: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          position: number
          public_url: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          position: number
          public_url: string
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          position?: number
          public_url?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_images_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          boost_tier: string | null
          boosted_until: string | null
          campus_id: string
          category_id: string
          condition: string
          created_at: string
          description: string
          expires_at: string
          hostel_or_area: string
          id: string
          is_demo: boolean
          is_negotiable: boolean
          price_ngn: number
          renewed_at: string | null
          search_tsv: unknown
          seller_id: string
          short_code: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          boost_tier?: string | null
          boosted_until?: string | null
          campus_id: string
          category_id: string
          condition: string
          created_at?: string
          description: string
          expires_at?: string
          hostel_or_area?: string
          id?: string
          is_demo?: boolean
          is_negotiable?: boolean
          price_ngn: number
          renewed_at?: string | null
          search_tsv?: never
          seller_id: string
          short_code: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          boost_tier?: string | null
          boosted_until?: string | null
          campus_id?: string
          category_id?: string
          condition?: string
          created_at?: string
          description?: string
          expires_at?: string
          hostel_or_area?: string
          id?: string
          is_demo?: boolean
          is_negotiable?: boolean
          price_ngn?: number
          renewed_at?: string | null
          search_tsv?: never
          seller_id?: string
          short_code?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          href: string | null
          id: string
          is_read: boolean
          metadata: NonNullable<Json>
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          href?: string | null
          id?: string
          is_read?: boolean
          metadata?: NonNullable<Json>
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          href?: string | null
          id?: string
          is_read?: boolean
          metadata?: NonNullable<Json>
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_contacts: {
        Row: {
          updated_at: string
          user_id: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          updated_at?: string
          user_id: string
          whatsapp_number: string
        }
        Update: {
          updated_at?: string
          user_id?: string
          whatsapp_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          banned_reason: string | null
          bio: string
          campus_id: string | null
          created_at: string
          full_name: string
          hostel_or_area: string
          id: string
          is_banned: boolean
          is_verified: boolean
          onboarding_completed: boolean
          rating_avg: number
          rating_count: number
          role: string
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          banned_reason?: string | null
          bio?: string
          campus_id?: string | null
          created_at?: string
          full_name?: string
          hostel_or_area?: string
          id: string
          is_banned?: boolean
          is_verified?: boolean
          onboarding_completed?: boolean
          rating_avg?: number
          rating_count?: number
          role?: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          banned_reason?: string | null
          bio?: string
          campus_id?: string | null
          created_at?: string
          full_name?: string
          hostel_or_area?: string
          id?: string
          is_banned?: boolean
          is_verified?: boolean
          onboarding_completed?: boolean
          rating_avg?: number
          rating_count?: number
          role?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      ratings: {
        Row: {
          comment: string
          created_at: string
          deal_id: string
          id: string
          ratee_id: string
          rater_id: string
          score: number
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          deal_id: string
          id?: string
          ratee_id: string
          rater_id: string
          score: number
        }
        Update: {
          comment?: string
          created_at?: string
          deal_id?: string
          id?: string
          ratee_id?: string
          rater_id?: string
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "ratings_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_ratee_id_fkey"
            columns: ["ratee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_rater_id_fkey"
            columns: ["rater_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          details: string
          id: string
          reason: string
          reporter_id: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          reason: string
          reporter_id: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          reason?: string
          reporter_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      request_offers: {
        Row: {
          created_at: string
          id: string
          listing_id: string | null
          message: string
          photo_storage_path: string | null
          photo_url: string | null
          price_ngn: number
          request_id: string
          seller_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id?: string | null
          message: string
          photo_storage_path?: string | null
          photo_url?: string | null
          price_ngn: number
          request_id: string
          seller_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string | null
          message?: string
          photo_storage_path?: string | null
          photo_url?: string | null
          price_ngn?: number
          request_id?: string
          seller_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_offers_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_offers_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_offers_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          accepted_offer_id: string | null
          budget_ngn: number
          buyer_id: string
          campus_id: string
          category_id: string
          created_at: string
          description: string
          hostel_or_area: string
          id: string
          is_demo: boolean
          needed_by: string
          offer_count: number
          search_tsv: unknown
          short_code: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_offer_id?: string | null
          budget_ngn: number
          buyer_id: string
          campus_id: string
          category_id: string
          created_at?: string
          description: string
          hostel_or_area?: string
          id?: string
          is_demo?: boolean
          needed_by: string
          offer_count?: number
          search_tsv?: never
          short_code: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          accepted_offer_id?: string | null
          budget_ngn?: number
          buyer_id?: string
          campus_id?: string
          category_id?: string
          created_at?: string
          description?: string
          hostel_or_area?: string
          id?: string
          is_demo?: boolean
          needed_by?: string
          offer_count?: number
          search_tsv?: never
          short_code?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_accepted_offer_fk"
            columns: ["accepted_offer_id"]
            isOneToOne: false
            referencedRelation: "request_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_requests: {
        Row: {
          campus_id: string
          id: string
          id_storage_path: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          status: string
          submitted_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campus_id: string
          id?: string
          id_storage_path?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string
          submitted_at?: string
          user_id: string
        }
        Update: {
          campus_id?: string
          id?: string
          id_storage_path?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string
          submitted_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_requests_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_requests_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_request_offer: {
        Args: {
          p_offer_id: string
          p_request_id: string
        }
        Returns: Json
      }
      consume_rate_limit: {
        Args: {
          p_action: string
          p_max_requests: number
          p_window_seconds: number
        }
        Returns: boolean
      }
      create_deal_with_code: {
        Args: {
          p_agreed_price_ngn?: number
          p_bundle_id?: string
          p_buyer_id: string
          p_listing_id?: string
          p_offer_id?: string
          p_request_id?: string
        }
        Returns: string
      }
      delete_own_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      verify_deal_code: {
        Args: { p_code: string; p_deal_id: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
