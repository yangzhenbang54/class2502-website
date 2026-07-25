/**
 * Database type definitions.
 *
 * Generated to match the migration schema defined in:
 *   supabase/migrations/ (TASK-003)
 *   docs/02_Database.md
 *
 * When a live Supabase instance is available, these can be regenerated via:
 *   npx supabase gen types typescript --linked > src/types/database.ts
 */

export interface Database {
  public: {
    Tables: {
      roles: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          permission_level: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          permission_level?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          permission_level?: number;
          created_at?: string;
        };
      };
      students: {
        Row: {
          id: string;
          student_id: string;
          name: string;
          email: string;
          avatar_url: string | null;
          role_id: string;
          is_active: boolean;
          last_sign_in_at: string | null;
          password_changed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          student_id: string;
          name: string;
          email: string;
          avatar_url?: string | null;
          role_id: string;
          is_active?: boolean;
          last_sign_in_at?: string | null;
          password_changed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          name?: string;
          email?: string;
          avatar_url?: string | null;
          role_id?: string;
          is_active?: boolean;
          last_sign_in_at?: string | null;
          password_changed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          student_id: string;
          nickname: string | null;
          bio: string | null;
          phone: string | null;
          birthday: string | null;
          hometown: string | null;
          hobbies: string[] | null;
          social_links: Record<string, string> | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          nickname?: string | null;
          bio?: string | null;
          phone?: string | null;
          birthday?: string | null;
          hometown?: string | null;
          hobbies?: string[] | null;
          social_links?: Record<string, string> | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          nickname?: string | null;
          bio?: string | null;
          phone?: string | null;
          birthday?: string | null;
          hometown?: string | null;
          hobbies?: string[] | null;
          social_links?: Record<string, string> | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      courses: {
        Row: {
          id: string;
          name: string;
          code: string | null;
          semester: string;
          teacher: string | null;
          description: string | null;
          schedule: Record<string, unknown> | null;
          classroom: string | null;
          credits: number | null;
          course_type: string | null;
          color: string | null;
          sort_order: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          code?: string | null;
          semester: string;
          teacher?: string | null;
          description?: string | null;
          schedule?: Record<string, unknown> | null;
          classroom?: string | null;
          credits?: number | null;
          course_type?: string | null;
          color?: string | null;
          sort_order?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          code?: string | null;
          semester?: string;
          teacher?: string | null;
          description?: string | null;
          schedule?: Record<string, unknown> | null;
          classroom?: string | null;
          credits?: number | null;
          course_type?: string | null;
          color?: string | null;
          sort_order?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      course_files: {
        Row: {
          id: string;
          course_id: string;
          name: string;
          file_url: string;
          file_type: string;
          file_size: number | null;
          uploaded_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          course_id: string;
          name: string;
          file_url: string;
          file_type: string;
          file_size?: number | null;
          uploaded_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          course_id?: string;
          name?: string;
          file_url?: string;
          file_type?: string;
          file_size?: number | null;
          uploaded_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      notices: {
        Row: {
          id: string;
          title: string;
          content: string;
          summary: string | null;
          category: string;
          is_pinned: boolean;
          is_published: boolean;
          published_at: string | null;
          author_id: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          content: string;
          summary?: string | null;
          category?: string;
          is_pinned?: boolean;
          is_published?: boolean;
          published_at?: string | null;
          author_id: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          content?: string;
          summary?: string | null;
          category?: string;
          is_pinned?: boolean;
          is_published?: boolean;
          published_at?: string | null;
          author_id?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      resources: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          category: string;
          file_url: string | null;
          file_type: string | null;
          file_size: number | null;
          tags: string[] | null;
          download_count: number;
          uploaded_by: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          category?: string;
          file_url?: string | null;
          file_type?: string | null;
          file_size?: number | null;
          tags?: string[] | null;
          download_count?: number;
          uploaded_by: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          category?: string;
          file_url?: string | null;
          file_type?: string | null;
          file_size?: number | null;
          tags?: string[] | null;
          download_count?: number;
          uploaded_by?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      activities: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          location: string | null;
          start_time: string;
          end_time: string | null;
          cover_image_url: string | null;
          max_participants: number | null;
          status: string;
          organizer_id: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          location?: string | null;
          start_time: string;
          end_time?: string | null;
          cover_image_url?: string | null;
          max_participants?: number | null;
          status?: string;
          organizer_id: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          location?: string | null;
          start_time?: string;
          end_time?: string | null;
          cover_image_url?: string | null;
          max_participants?: number | null;
          status?: string;
          organizer_id?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      activity_members: {
        Row: {
          id: string;
          activity_id: string;
          student_id: string;
          status: string;
          registered_at: string;
          notes: string | null;
        };
        Insert: {
          id?: string;
          activity_id: string;
          student_id: string;
          status?: string;
          registered_at?: string;
          notes?: string | null;
        };
        Update: {
          id?: string;
          activity_id?: string;
          student_id?: string;
          status?: string;
          registered_at?: string;
          notes?: string | null;
        };
      };
      albums: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          cover_photo_url: string | null;
          photo_count: number;
          is_published: boolean;
          activity_id: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          cover_photo_url?: string | null;
          photo_count?: number;
          is_published?: boolean;
          activity_id?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          cover_photo_url?: string | null;
          photo_count?: number;
          is_published?: boolean;
          activity_id?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      photos: {
        Row: {
          id: string;
          album_id: string;
          title: string | null;
          url: string;
          thumbnail_url: string | null;
          file_size: number | null;
          width: number | null;
          height: number | null;
          sort_order: number;
          uploaded_by: string;
          taken_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          album_id: string;
          title?: string | null;
          url: string;
          thumbnail_url?: string | null;
          file_size?: number | null;
          width?: number | null;
          height?: number | null;
          sort_order?: number;
          uploaded_by: string;
          taken_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          album_id?: string;
          title?: string | null;
          url?: string;
          thumbnail_url?: string | null;
          file_size?: number | null;
          width?: number | null;
          height?: number | null;
          sort_order?: number;
          uploaded_by?: string;
          taken_at?: string | null;
          created_at?: string;
        };
      };
      files: {
        Row: {
          id: string;
          name: string;
          original_name: string;
          file_url: string;
          file_type: string;
          file_size: number;
          category: string;
          folder_path: string | null;
          uploaded_by: string;
          download_count: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          original_name: string;
          file_url: string;
          file_type: string;
          file_size: number;
          category?: string;
          folder_path?: string | null;
          uploaded_by: string;
          download_count?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          original_name?: string;
          file_url?: string;
          file_type?: string;
          file_size?: number;
          category?: string;
          folder_path?: string | null;
          uploaded_by?: string;
          download_count?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
    };
    Views: Record<string, { [key: string]: unknown }>;
    Functions: {
      get_user_role: {
        Args: Record<string, never>;
        Returns: string | null;
      };
      is_committee_or_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
