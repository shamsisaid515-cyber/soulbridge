export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.2';
  };
  public: {
    Tables: {
      matches: {
        Row: {
          closed_at: string | null;
          created_at: string;
          id: string;
          participant_a: string;
          participant_b: string;
          shared_topics: string[];
          status: string;
        };
        Insert: {
          closed_at?: string | null;
          created_at?: string;
          id?: string;
          participant_a: string;
          participant_b: string;
          shared_topics?: string[];
          status?: string;
        };
        Update: {
          closed_at?: string | null;
          created_at?: string;
          id?: string;
          participant_a?: string;
          participant_b?: string;
          shared_topics?: string[];
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'matches_participant_a_fkey';
            columns: ['participant_a'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_participant_b_fkey';
            columns: ['participant_b'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      messages: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          match_id: string;
          sender_id: string;
        };
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          match_id: string;
          sender_id?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          match_id?: string;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'messages_match_id_fkey';
            columns: ['match_id'];
            isOneToOne: false;
            referencedRelation: 'matches';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          id: string;
          intensity: number;
          is_anonymous: boolean;
          is_available: boolean;
          topics: string[];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
          intensity?: number;
          is_anonymous?: boolean;
          is_available?: boolean;
          topics?: string[];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
          intensity?: number;
          is_anonymous?: boolean;
          is_available?: boolean;
          topics?: string[];
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_active_match: {
        Args: Record<PropertyKey, never>;
        Returns: {
          match_id: string;
          peer_display_name: string;
          peer_id: string;
          peer_is_anonymous: boolean;
          shared_topics: string[];
        }[];
      };
      get_match_peer: {
        Args: { p_match_id: string };
        Returns: {
          match_id: string;
          peer_display_name: string;
          peer_id: string;
          peer_is_anonymous: boolean;
          shared_topics: string[];
        }[];
      };
      leave_match: { Args: { p_match_id: string }; Returns: undefined };
      request_peer_match: {
        Args: { p_intensity: number; p_topics: string[] };
        Returns: {
          match_id: string;
          peer_display_name: string;
          peer_id: string;
          peer_is_anonymous: boolean;
          shared_topics: string[];
        }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
