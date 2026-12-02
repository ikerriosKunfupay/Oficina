export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      agent_versions: {
        Row: {
          agent_id: string
          instructions: string
          version: number
          workspace_id: string
        }
        Insert: {
          agent_id: string
          instructions: string
          version: number
          workspace_id: string
        }
        Update: {
          agent_id?: string
          instructions?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_versions_workspace_id_agent_id_fkey"
            columns: ["workspace_id", "agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      agents: {
        Row: {
          department: string
          description: string
          id: string
          name: string
          nickname: string | null
          workflow_role: string | null
          workspace_id: string
        }
        Insert: {
          department: string
          description: string
          id?: string
          name: string
          nickname?: string | null
          workflow_role?: string | null
          workspace_id: string
        }
        Update: {
          department?: string
          description?: string
          id?: string
          name?: string
          nickname?: string | null
          workflow_role?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agents_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      artifact_reviews: {
        Row: {
          artifact_id: string
          comment: string | null
          created_at: string
          decision: string
          reviewer_agent_id: string | null
          reviewer_id: string | null
          version: number
          workspace_id: string
        }
        Insert: {
          artifact_id: string
          comment?: string | null
          created_at?: string
          decision: string
          reviewer_agent_id?: string | null
          reviewer_id?: string | null
          version: number
          workspace_id: string
        }
        Update: {
          artifact_id?: string
          comment?: string | null
          created_at?: string
          decision?: string
          reviewer_agent_id?: string | null
          reviewer_id?: string | null
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artifact_reviews_workspace_id_reviewer_agent_id_fkey"
            columns: ["workspace_id", "reviewer_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "artifact_reviews_workspace_id_artifact_id_version_fkey"
            columns: ["workspace_id", "artifact_id", "version"]
            isOneToOne: true
            referencedRelation: "artifact_versions"
            referencedColumns: ["workspace_id", "artifact_id", "version"]
          },
        ]
      }
      artifact_versions: {
        Row: {
          artifact_id: string
          body: string
          created_at: string
          edited_by: string | null
          version: number
          workspace_id: string
        }
        Insert: {
          artifact_id: string
          body: string
          created_at?: string
          edited_by?: string | null
          version: number
          workspace_id: string
        }
        Update: {
          artifact_id?: string
          body?: string
          created_at?: string
          edited_by?: string | null
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artifact_versions_workspace_id_artifact_id_fkey"
            columns: ["workspace_id", "artifact_id"]
            isOneToOne: false
            referencedRelation: "artifacts"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      artifacts: {
        Row: {
          created_at: string
          id: string
          task_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          task_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          task_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artifacts_workspace_id_task_id_fkey"
            columns: ["workspace_id", "task_id"]
            isOneToOne: true
            referencedRelation: "tasks"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      memberships: {
        Row: {
          role: string
          user_id: string
          workspace_id: string
        }
        Insert: {
          role: string
          user_id: string
          workspace_id: string
        }
        Update: {
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      office_routines: {
        Row: {
          automatic_review: boolean
          brief: string
          enabled: boolean
          id: string
          local_time: string
          planned_since: string
          workspace_id: string
        }
        Insert: {
          automatic_review?: boolean
          brief: string
          enabled?: boolean
          id?: string
          local_time: string
          planned_since?: string
          workspace_id: string
        }
        Update: {
          automatic_review?: boolean
          brief?: string
          enabled?: boolean
          id?: string
          local_time?: string
          planned_since?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "office_routines_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      run_steps: {
        Row: {
          agent_id: string
          agent_version: number
          attempts: number
          completed_at: string | null
          input_tokens: number | null
          model: string | null
          output_tokens: number | null
          position: number
          provider: string | null
          result_body: string | null
          run_id: string
          started_at: string | null
          status: string
          workflow_role: string
          workspace_id: string
        }
        Insert: {
          agent_id: string
          agent_version: number
          attempts?: number
          completed_at?: string | null
          input_tokens?: number | null
          model?: string | null
          output_tokens?: number | null
          position: number
          provider?: string | null
          result_body?: string | null
          run_id: string
          started_at?: string | null
          status: string
          workflow_role: string
          workspace_id: string
        }
        Update: {
          agent_id?: string
          agent_version?: number
          attempts?: number
          completed_at?: string | null
          input_tokens?: number | null
          model?: string | null
          output_tokens?: number | null
          position?: number
          provider?: string | null
          result_body?: string | null
          run_id?: string
          started_at?: string | null
          status?: string
          workflow_role?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "run_steps_workspace_id_agent_id_agent_version_fkey"
            columns: ["workspace_id", "agent_id", "agent_version"]
            isOneToOne: false
            referencedRelation: "agent_versions"
            referencedColumns: ["workspace_id", "agent_id", "version"]
          },
          {
            foreignKeyName: "run_steps_workspace_id_run_id_fkey"
            columns: ["workspace_id", "run_id"]
            isOneToOne: false
            referencedRelation: "runs"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      runs: {
        Row: {
          attempts: number
          created_at: string
          finished_at: string | null
          id: string
          lease_token: string | null
          lease_until: string | null
          queue_message_id: number
          status: string
          task_id: string
          workspace_id: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          finished_at?: string | null
          id?: string
          lease_token?: string | null
          lease_until?: string | null
          queue_message_id: number
          status?: string
          task_id: string
          workspace_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          finished_at?: string | null
          id?: string
          lease_token?: string | null
          lease_until?: string | null
          queue_message_id?: number
          status?: string
          task_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "runs_workspace_id_task_id_fkey"
            columns: ["workspace_id", "task_id"]
            isOneToOne: true
            referencedRelation: "tasks"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      saved_message_deliveries: {
        Row: {
          artifact_id: string
          created_at: string
          id: string
          simulated_at: string | null
          version: number
          workspace_id: string
        }
        Insert: {
          artifact_id: string
          created_at?: string
          id?: string
          simulated_at?: string | null
          version: number
          workspace_id: string
        }
        Update: {
          artifact_id?: string
          created_at?: string
          id?: string
          simulated_at?: string | null
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_message_deliveries_workspace_id_artifact_id_version_fkey"
            columns: ["workspace_id", "artifact_id", "version"]
            isOneToOne: true
            referencedRelation: "artifact_reviews"
            referencedColumns: ["workspace_id", "artifact_id", "version"]
          },
        ]
      }
      tasks: {
        Row: {
          automatic_review: boolean
          agent_id: string
          agent_version: number
          brief: string
          created_at: string
          created_by: string | null
          id: string
          routine_day: string | null
          routine_id: string | null
          routine_scheduled_for: string | null
          status: string
          workspace_id: string
        }
        Insert: {
          automatic_review?: boolean
          agent_id: string
          agent_version: number
          brief: string
          created_at?: string
          created_by?: string | null
          id: string
          routine_day?: string | null
          routine_id?: string | null
          routine_scheduled_for?: string | null
          status?: string
          workspace_id: string
        }
        Update: {
          automatic_review?: boolean
          agent_id?: string
          agent_version?: number
          brief?: string
          created_at?: string
          created_by?: string | null
          id?: string
          routine_day?: string | null
          routine_id?: string | null
          routine_scheduled_for?: string | null
          status?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_routine_workspace_fk"
            columns: ["workspace_id", "routine_id"]
            isOneToOne: false
            referencedRelation: "office_routines"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "tasks_workspace_id_agent_id_agent_version_fkey"
            columns: ["workspace_id", "agent_id", "agent_version"]
            isOneToOne: false
            referencedRelation: "agent_versions"
            referencedColumns: ["workspace_id", "agent_id", "version"]
          },
        ]
      }
      workspaces: {
        Row: {
          id: string
          name: string
          timezone: string
        }
        Insert: {
          id?: string
          name: string
          timezone?: string
        }
        Update: {
          id?: string
          name?: string
          timezone?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_office_run: { Args: never; Returns: Json }
      create_office_task: {
        Args: { p_agent_id: string; p_automatic_review?: boolean; p_brief: string; p_request_id: string }
        Returns: string
      }
      enqueue_due_office_routines: { Args: never; Returns: number }
      finish_office_automatic_review: {
        Args: { p_decision: string; p_lease: string; p_note: string; p_run_id: string }
        Returns: boolean
      }
      finish_office_step: {
        Args: {
          p_body: string
          p_input_tokens?: number
          p_lease: string
          p_model?: string
          p_output_tokens?: number
          p_provider: string
          p_run_id: string
        }
        Returns: boolean
      }
      review_office_delivery: {
        Args: {
          p_action: string
          p_status: string
          p_task_id: string
          p_text?: string
          p_version: number
        }
        Returns: undefined
      }
      run_office_routine: {
        Args: { p_request_id: string; p_routine_id: string }
        Returns: string
      }
      save_office_routine: {
        Args: { p_automatic_review?: boolean; p_brief: string; p_enabled: boolean; p_local_time: string; p_workspace_id: string }
        Returns: string
      }
      simulate_office_saved_message: { Args: never; Returns: string }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
