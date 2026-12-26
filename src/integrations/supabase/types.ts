export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      admission_enquiries: {
        Row: {
          created_at: string;
          email: string;
          grade: string;
          id: string;
          internal_notes: string;
          message: string | null;
          parent_name: string;
          phone: string;
          status: string;
          student_name: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          grade: string;
          id?: string;
          internal_notes?: string;
          message?: string | null;
          parent_name: string;
          phone: string;
          status?: string;
          student_name: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          grade?: string;
          id?: string;
          internal_notes?: string;
          message?: string | null;
          parent_name?: string;
          phone?: string;
          status?: string;
          student_name?: string;
        };
        Relationships: [];
      };
      contact_messages: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          internal_notes: string;
          message: string | null;
          name: string;
          phone: string;
          status: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          internal_notes?: string;
          message?: string | null;
          name: string;
          phone: string;
          status?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          internal_notes?: string;
          message?: string | null;
          name?: string;
          phone?: string;
          status?: string;
        };
        Relationships: [];
      };
      gallery_albums: {
        Row: {
          created_at: string;
          description: string;
          event_date: string | null;
          id: string;
          is_published: boolean;
          title: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description?: string;
          event_date?: string | null;
          id?: string;
          is_published?: boolean;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          event_date?: string | null;
          id?: string;
          is_published?: boolean;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      gallery_photos: {
        Row: {
          album_id: string | null;
          caption: string;
          created_at: string;
          description: string;
          event_date: string | null;
          id: string;
          is_published: boolean;
          section: string;
          storage_path: string | null;
          title: string;
          url: string;
        };
        Insert: {
          album_id?: string | null;
          caption?: string;
          created_at?: string;
          description?: string;
          event_date?: string | null;
          id?: string;
          is_published?: boolean;
          section?: string;
          storage_path?: string | null;
          title: string;
          url: string;
        };
        Update: {
          album_id?: string | null;
          caption?: string;
          created_at?: string;
          description?: string;
          event_date?: string | null;
          id?: string;
          is_published?: boolean;
          section?: string;
          storage_path?: string | null;
          title?: string;
          url?: string;
        };
        Relationships: [];
      };
      gallery_images: {
        Row: {
          caption: string;
          category: string;
          created_at: string;
          id: string;
          image_path: string;
          is_published: boolean;
          sort_order: number;
        };
        Insert: {
          caption?: string;
          category?: string;
          created_at?: string;
          id?: string;
          image_path: string;
          is_published?: boolean;
          sort_order?: number;
        };
        Update: {
          caption?: string;
          category?: string;
          created_at?: string;
          id?: string;
          image_path?: string;
          is_published?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      staff: {
        Row: {
          category: string;
          created_at: string;
          designation: string;
          id: string;
          is_published: boolean;
          name: string;
          photo_path: string | null;
          qualification: string;
          sort_order: number;
        };
        Insert: {
          category?: string;
          created_at?: string;
          designation: string;
          id?: string;
          is_published?: boolean;
          name: string;
          photo_path?: string | null;
          qualification?: string;
          sort_order?: number;
        };
        Update: {
          category?: string;
          created_at?: string;
          designation?: string;
          id?: string;
          is_published?: boolean;
          name?: string;
          photo_path?: string | null;
          qualification?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      events: {
        Row: {
          created_at: string;
          description: string;
          event_date: string;
          id: string;
          is_published: boolean;
          title: string;
        };
        Insert: {
          created_at?: string;
          description?: string;
          event_date: string;
          id?: string;
          is_published?: boolean;
          title: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          event_date?: string;
          id?: string;
          is_published?: boolean;
          title?: string;
        };
        Relationships: [];
      };
      notices: {
        Row: {
          body: string;
          created_at: string;
          detail: string;
          id: string;
          is_published: boolean;
          published_at: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          body?: string;
          created_at?: string;
          detail?: string;
          id?: string;
          is_published?: boolean;
          published_at?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          detail?: string;
          id?: string;
          is_published?: boolean;
          published_at?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_images: {
        Row: {
          created_at: string;
          description: string;
          file_name: string | null;
          id: string;
          image_url: string | null;
          is_published: boolean;
          section: string;
          slot_key: string;
          storage_path: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description?: string;
          file_name?: string | null;
          id?: string;
          image_url?: string | null;
          is_published?: boolean;
          section?: string;
          slot_key: string;
          storage_path?: string | null;
          title?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          file_name?: string | null;
          id?: string;
          image_url?: string | null;
          is_published?: boolean;
          section?: string;
          slot_key?: string;
          storage_path?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      website_content: {
        Row: {
          content_key: string;
          id: string;
          is_published: boolean;
          label: string;
          published_value: string;
          section: string;
          updated_at: string;
        };
        Insert: {
          content_key: string;
          id?: string;
          is_published?: boolean;
          label: string;
          published_value?: string;
          section: string;
          updated_at?: string;
        };
        Update: {
          content_key?: string;
          id?: string;
          is_published?: boolean;
          label?: string;
          published_value?: string;
          section?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      owner_accounts: {
        Row: {
          created_at: string;
          singleton: boolean;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          singleton?: boolean;
          user_id: string;
        };
        Update: {
          created_at?: string;
          singleton?: boolean;
          user_id?: string;
        };
        Relationships: [];
      };
      website_content_drafts: {
        Row: {
          content_key: string;
          draft_value: string;
          updated_at: string;
        };
        Insert: {
          content_key: string;
          draft_value?: string;
          updated_at?: string;
        };
        Update: {
          content_key?: string;
          draft_value?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      notice_drafts: {
        Row: {
          detail: string;
          notice_id: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          detail: string;
          notice_id: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          detail?: string;
          notice_id?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      gallery_album_drafts: {
        Row: {
          album_id: string;
          description: string;
          event_date: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          album_id: string;
          description?: string;
          event_date?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          album_id?: string;
          description?: string;
          event_date?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      gallery_photo_drafts: {
        Row: {
          description: string;
          photo_id: string;
          storage_path: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          description?: string;
          photo_id: string;
          storage_path?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          description?: string;
          photo_id?: string;
          storage_path?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_image_drafts: {
        Row: {
          description: string;
          file_name: string | null;
          section: string;
          slot_key: string;
          storage_path: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          description?: string;
          file_name?: string | null;
          section?: string;
          slot_key: string;
          storage_path?: string | null;
          title?: string;
          updated_at?: string;
        };
        Update: {
          description?: string;
          file_name?: string | null;
          section?: string;
          slot_key?: string;
          storage_path?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: "create" | "update" | "delete";
          created_at: string;
          id: string;
          record_id: string | null;
          table_name: string;
          user_id: string | null;
        };
        Insert: {
          action: "create" | "update" | "delete";
          created_at?: string;
          id?: string;
          record_id?: string | null;
          table_name: string;
          user_id?: string | null;
        };
        Update: {
          action?: "create" | "update" | "delete";
          created_at?: string;
          id?: string;
          record_id?: string | null;
          table_name?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_current_user_owner: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "admin" | "editor" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "editor", "user"],
    },
  },
} as const;
