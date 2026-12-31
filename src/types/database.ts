
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "analytics_events": {
                  Row: {
                    "created_at": string,"day": string,"id": number,"name": string,"referrer_host": string | null,"visitor_day_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day"?: string,"id"?: never,"name": string,"referrer_host"?: string | null,"visitor_day_hash": string
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"id"?: never,"name"?: string,"referrer_host"?: string | null,"visitor_day_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"commitment_reflections": {
                  Row: {
                    "commitment_id": string,"created_at": string,"explanation": string,"id": string,"kind": Database["public"]['Enums']["reflection_kind"],"milestones_done": number,"milestones_total": number,"reason": Database["public"]['Enums']["leave_reason"] | null,"reflection": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "commitment_id": string,"created_at"?: string,"explanation"?: string,"id"?: string,"kind": Database["public"]['Enums']["reflection_kind"],"milestones_done": number,"milestones_total": number,"reason"?: Database["public"]['Enums']["leave_reason"] | null,"reflection"?: string,"user_id": string
                  }
                  Update: {
                    "commitment_id"?: string,"created_at"?: string,"explanation"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["reflection_kind"],"milestones_done"?: number,"milestones_total"?: number,"reason"?: Database["public"]['Enums']["leave_reason"] | null,"reflection"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "commitment_reflections_commitment_id_user_id_fkey"
      columns: ["commitment_id","user_id"]
isOneToOne: false
      referencedRelation: "commitments"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"commitments": {
                  Row: {
                    "created_at": string,"definition_of_done": string,"description": string,"ended_at": string | null,"id": string,"leave_considered_at": string | null,"next_step": string,"original_definition_of_done": string,"problem": string,"reason": string,"repo_full_name": string | null,"started_at": string,"status": Database["public"]['Enums']["commitment_status"],"target_date": string,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"definition_of_done": string,"description"?: string,"ended_at"?: string | null,"id"?: string,"leave_considered_at"?: string | null,"next_step"?: string,"original_definition_of_done": string,"problem"?: string,"reason": string,"repo_full_name"?: string | null,"started_at"?: string,"status"?: Database["public"]['Enums']["commitment_status"],"target_date": string,"title": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"definition_of_done"?: string,"description"?: string,"ended_at"?: string | null,"id"?: string,"leave_considered_at"?: string | null,"next_step"?: string,"original_definition_of_done"?: string,"problem"?: string,"reason"?: string,"repo_full_name"?: string | null,"started_at"?: string,"status"?: Database["public"]['Enums']["commitment_status"],"target_date"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "commitments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"feedback": {
                  Row: {
                    "created_at": string,"id": string,"kind": Database["public"]['Enums']["feedback_kind"],"may_quote": boolean,"message": string,"page": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["feedback_kind"],"may_quote"?: boolean,"message": string,"page"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["feedback_kind"],"may_quote"?: boolean,"message"?: string,"page"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "feedback_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"github_connections": {
                  Row: {
                    "connected_at": string,"login": string,"token_ciphertext": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "connected_at"?: string,"login": string,"token_ciphertext": string,"user_id": string
                  }
                  Update: {
                    "connected_at"?: string,"login"?: string,"token_ciphertext"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "github_connections_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ideas": {
                  Row: {
                    "archived_at": string | null,"category": Database["public"]['Enums']["idea_category"],"created_at": string,"description": string,"id": string,"links": (string)[],"notes": string,"promoted_commitment_id": string | null,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"category"?: Database["public"]['Enums']["idea_category"],"created_at"?: string,"description"?: string,"id"?: string,"links"?: (string)[],"notes"?: string,"promoted_commitment_id"?: string | null,"title": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"category"?: Database["public"]['Enums']["idea_category"],"created_at"?: string,"description"?: string,"id"?: string,"links"?: (string)[],"notes"?: string,"promoted_commitment_id"?: string | null,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ideas_promoted_commitment_id_fkey"
      columns: ["promoted_commitment_id"]
isOneToOne: false
      referencedRelation: "commitments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ideas_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "created_at": string,"id": string,"invitee_id": string,"inviter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"invitee_id": string,"inviter_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"invitee_id"?: string,"inviter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_invitee_id_fkey"
      columns: ["invitee_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_inviter_id_fkey"
      columns: ["inviter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"milestones": {
                  Row: {
                    "commitment_id": string,"completed_at": string | null,"created_at": string,"id": string,"position": number,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "commitment_id": string,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"position": number,"title": string,"user_id": string
                  }
                  Update: {
                    "commitment_id"?: string,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"position"?: number,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "milestones_commitment_id_user_id_fkey"
      columns: ["commitment_id","user_id"]
isOneToOne: false
      referencedRelation: "commitments"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "cooling_off_hours": number,"created_at": string,"display_name": string,"id": string,"invite_code": string,"is_internal": boolean,"onboarded_at": string | null,"timezone": string,"updated_at": string,"weekly_email_last_week": string | null,"weekly_email_opt_in": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "cooling_off_hours"?: number,"created_at"?: string,"display_name"?: string,"id": string,"invite_code"?: string,"is_internal"?: boolean,"onboarded_at"?: string | null,"timezone"?: string,"updated_at"?: string,"weekly_email_last_week"?: string | null,"weekly_email_opt_in"?: boolean
                  }
                  Update: {
                    "cooling_off_hours"?: number,"created_at"?: string,"display_name"?: string,"id"?: string,"invite_code"?: string,"is_internal"?: boolean,"onboarded_at"?: string | null,"timezone"?: string,"updated_at"?: string,"weekly_email_last_week"?: string | null,"weekly_email_opt_in"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"progress_entries": {
                  Row: {
                    "accomplished": string,"blocker": string,"commitment_id": string,"created_at": string,"id": string,"next_step": string,"user_id": string,"worked_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accomplished"?: string,"blocker"?: string,"commitment_id": string,"created_at"?: string,"id"?: string,"next_step"?: string,"user_id": string,"worked_on"?: string
                  }
                  Update: {
                    "accomplished"?: string,"blocker"?: string,"commitment_id"?: string,"created_at"?: string,"id"?: string,"next_step"?: string,"user_id"?: string,"worked_on"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "progress_entries_commitment_id_user_id_fkey"
      columns: ["commitment_id","user_id"]
isOneToOne: false
      referencedRelation: "commitments"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"rate_limits": {
                  Row: {
                    "hits": number,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hits"?: number,"key": string,"window_start": string
                  }
                  Update: {
                    "hits"?: number,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"shipping_records": {
                  Row: {
                    "accomplished": string,"commitment_id": string,"definition_of_done": string,"deployment_url": string | null,"description": string,"id": string,"is_public": boolean,"learned": string,"milestones_total": number,"public_slug": string,"release_notes": string,"repository_url": string | null,"shipped_at": string,"show_description": boolean,"show_links": boolean,"started_at": string,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accomplished": string,"commitment_id": string,"definition_of_done": string,"deployment_url"?: string | null,"description": string,"id"?: string,"is_public"?: boolean,"learned"?: string,"milestones_total": number,"public_slug"?: string,"release_notes"?: string,"repository_url"?: string | null,"shipped_at"?: string,"show_description"?: boolean,"show_links"?: boolean,"started_at": string,"title": string,"user_id": string
                  }
                  Update: {
                    "accomplished"?: string,"commitment_id"?: string,"definition_of_done"?: string,"deployment_url"?: string | null,"description"?: string,"id"?: string,"is_public"?: boolean,"learned"?: string,"milestones_total"?: number,"public_slug"?: string,"release_notes"?: string,"repository_url"?: string | null,"shipped_at"?: string,"show_description"?: boolean,"show_links"?: boolean,"started_at"?: string,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shipping_records_commitment_id_user_id_fkey"
      columns: ["commitment_id","user_id"]
isOneToOne: false
      referencedRelation: "commitments"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"weekly_reviews": {
                  Row: {
                    "accomplished": string,"created_at": string,"id": string,"meaningful": Database["public"]['Enums']["week_verdict"],"next_focus": string,"slowed_by": string,"stats": NonNullable<Json>,"tempted": boolean,"updated_at": string,"user_id": string,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accomplished"?: string,"created_at"?: string,"id"?: string,"meaningful": Database["public"]['Enums']["week_verdict"],"next_focus": string,"slowed_by"?: string,"stats": NonNullable<Json>,"tempted": boolean,"updated_at"?: string,"user_id": string,"week_start": string
                  }
                  Update: {
                    "accomplished"?: string,"created_at"?: string,"id"?: string,"meaningful"?: Database["public"]['Enums']["week_verdict"],"next_focus"?: string,"slowed_by"?: string,"stats"?: NonNullable<Json>,"tempted"?: boolean,"updated_at"?: string,"user_id"?: string,"week_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "weekly_reviews_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_milestone":
{ Args: { "p_commitment_id": string,"p_title": string }; Returns: string
                           },
"are_http_urls":
{ Args: { "p": (string)[] }; Returns: boolean
                           },
"check_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"claim_invitation":
{ Args: { "p_code": string }; Returns: undefined
                           },
"claim_weekly_emails":
{ Args: { "p_limit": number }; Returns: {
              "display_name": string,"done": number,"email": string,"next_step": string,"project": string,"total": number,"user_id": string
            }[]
                           },
"create_commitment":
{ Args: { "p_definition_of_done": string,"p_description": string,"p_id": string,"p_idea_id"?: string,"p_milestones": (string)[],"p_next_step": string,"p_problem": string,"p_reason": string,"p_target_date": string,"p_title": string }; Returns: string
                           },
"current_week_start":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"get_public_shipment":
{ Args: { "p_slug": string }; Returns: {
              "builder": string,"deployment_url": string,"description": string,"milestones_total": number,"repository_url": string,"shipped_at": string,"started_at": string,"title": string
            }[]
                           },
"is_http_url":
{ Args: { "p": string }; Returns: boolean
                           },
"is_timezone":
{ Args: { "p": string }; Returns: boolean
                           },
"leave_commitment":
{ Args: { "p_commitment_id": string,"p_explanation": string,"p_outcome": Database["public"]['Enums']["commitment_status"],"p_reason": Database["public"]['Enums']["leave_reason"],"p_reflection": string }; Returns: undefined
                           },
"lock_active_commitment":
{ Args: { "p_id": string }; Returns: {
              "created_at": string,
"definition_of_done": string,
"description": string,
"ended_at": string | null,
"id": string,
"leave_considered_at": string | null,
"next_step": string,
"original_definition_of_done": string,
"problem": string,
"reason": string,
"repo_full_name": string | null,
"started_at": string,
"status": Database["public"]['Enums']["commitment_status"],
"target_date": string,
"title": string,
"updated_at": string,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "commitments"
        isOneToOne: true
        isSetofReturn: false
      } },
"log_progress":
{ Args: { "p_accomplished": string,"p_blocker": string,"p_commitment_id": string,"p_next_step": string,"p_worked_on": string }; Returns: string
                           },
"product_metrics":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"record_reflection":
{ Args: { "p_commitment": Omit<Database["public"]['Tables']["commitments"]['Row'], Database["public"]['Tables']["commitments"]['ComputedFields']>,"p_explanation": string,"p_kind": Database["public"]['Enums']["reflection_kind"],"p_reason": Database["public"]['Enums']["leave_reason"],"p_reflection": string }; Returns: undefined
                           },
"reorder_milestones":
{ Args: { "p_commitment_id": string,"p_ids": (string)[] }; Returns: undefined
                           },
"require_user":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"resume_commitment":
{ Args: { "p_commitment_id": string }; Returns: undefined
                           },
"save_weekly_review":
{ Args: { "p_accomplished": string,"p_meaningful": Database["public"]['Enums']["week_verdict"],"p_next_focus": string,"p_slowed_by": string,"p_tempted": boolean }; Returns: string
                           },
"set_milestone_done":
{ Args: { "p_done": boolean,"p_milestone_id": string }; Returns: undefined
                           },
"ship_commitment":
{ Args: { "p_accomplished": string,"p_commitment_id": string,"p_deployment_url": string,"p_learned": string,"p_release_notes": string,"p_repository_url": string }; Returns: string
                           },
"sleep_on_leaving":
{ Args: { "p_commitment_id": string }; Returns: undefined
                           },
"stay_with_commitment":
{ Args: { "p_commitment_id": string,"p_explanation"?: string,"p_reason"?: Database["public"]['Enums']["leave_reason"] }; Returns: undefined
                           },
"week_stats":
{ Args: { "p_week_start": string }; Returns: Json
                           }
          }
          Enums: {
            "commitment_status": "active"|"paused"|"abandoned"|"shipped","feedback_kind": "bug"|"confusing"|"missing"|"suggestion","idea_category": "product"|"tool"|"library"|"experiment"|"learning"|"other","leave_reason": "stuck"|"lost_interest"|"not_valuable"|"better_opportunity"|"circumstances"|"other","reflection_kind": "stayed"|"paused"|"abandoned"|"resumed"|"shipped","week_verdict": "yes"|"somewhat"|"no"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "commitment_status": ["active", "paused", "abandoned", "shipped"],"feedback_kind": ["bug", "confusing", "missing", "suggestion"],"idea_category": ["product", "tool", "library", "experiment", "learning", "other"],"leave_reason": ["stuck", "lost_interest", "not_valuable", "better_opportunity", "circumstances", "other"],"reflection_kind": ["stayed", "paused", "abandoned", "resumed", "shipped"],"week_verdict": ["yes", "somewhat", "no"]
          }
        }
} as const
