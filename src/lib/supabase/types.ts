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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      households: {
        Row: { id: string; name: string; join_code: string; created_by: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; name?: string; join_code: string; created_by?: string | null; created_at?: string; updated_at?: string }
        Update: { name?: string }
        Relationships: []
      }
      household_members: {
        Row: { user_id: string; household_id: string; display_name: string | null; role: "owner" | "member"; joined_at: string }
        Insert: { user_id: string; household_id: string; display_name?: string | null; role?: "owner" | "member"; joined_at?: string }
        Update: { display_name?: string | null }
        Relationships: [
          { foreignKeyName: "household_members_household_id_fkey"; columns: ["household_id"]; isOneToOne: false; referencedRelation: "households"; referencedColumns: ["id"] },
        ]
      }
      categories: {
        Row: {
          id: string
          household_id: string
          name: string
          tier: Database["public"]["Enums"]["category_tier"]
          default_planned: number
          seasonal_months: number[] | null
          note: string | null
          is_placeholder: boolean
          is_archived: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          household_id: string
          name: string
          tier: Database["public"]["Enums"]["category_tier"]
          default_planned?: number
          seasonal_months?: number[] | null
          note?: string | null
          is_placeholder?: boolean
          is_archived?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          tier?: Database["public"]["Enums"]["category_tier"]
          default_planned?: number
          seasonal_months?: number[] | null
          note?: string | null
          is_placeholder?: boolean
          is_archived?: boolean
          sort_order?: number
        }
        Relationships: [
          { foreignKeyName: "categories_household_id_fkey"; columns: ["household_id"]; isOneToOne: false; referencedRelation: "households"; referencedColumns: ["id"] },
        ]
      }
      budget_years: {
        Row: { household_id: string; year: number; opened_at: string }
        Insert: { household_id: string; year: number; opened_at?: string }
        Update: never
        Relationships: []
      }
      monthly_plans: {
        Row: { id: string; household_id: string; category_id: string; year: number; month: number; planned: number; updated_at: string }
        Insert: { id?: string; household_id: string; category_id: string; year: number; month: number; planned?: number; updated_at?: string }
        Update: { planned?: number }
        Relationships: [
          { foreignKeyName: "monthly_plans_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "categories"; referencedColumns: ["id"] },
        ]
      }
      transactions: {
        Row: {
          id: string
          household_id: string
          category_id: string
          amount: number
          spent_on: string
          note: string | null
          source: string
          added_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          household_id: string
          category_id: string
          amount: number
          spent_on?: string
          note?: string | null
          source?: string
          added_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          amount?: number
          spent_on?: string
          note?: string | null
        }
        Relationships: [
          { foreignKeyName: "transactions_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "categories"; referencedColumns: ["id"] },
        ]
      }
      bonus_split_rules: {
        Row: { household_id: string; debt_paydown_percent: number; retirement_percent: number; house_savings_percent: number; updated_at: string }
        Insert: { household_id: string; debt_paydown_percent?: number; retirement_percent?: number; house_savings_percent?: number; updated_at?: string }
        Update: { debt_paydown_percent?: number; retirement_percent?: number; house_savings_percent?: number }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ensure_year: { Args: { p_year: number }; Returns: undefined }
      is_household_member: { Args: { hid: string }; Returns: boolean }
      join_code_exists: { Args: { p_code: string }; Returns: boolean }
      my_household_id: { Args: Record<PropertyKey, never>; Returns: string }
      regenerate_join_code: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      category_tier: "income" | "need" | "want"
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
    Enums: {
      category_tier: ["income", "need", "want"],
    },
  },
} as const
