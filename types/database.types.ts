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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      access_grant: {
        Row: {
          created_at: string
          email: string
          granted_until: string | null
          note: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          granted_until?: string | null
          note?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          granted_until?: string | null
          note?: string | null
        }
        Relationships: []
      }
      app_setting: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      appointment: {
        Row: {
          case_id: string | null
          created_at: string
          deleted_at: string | null
          duration_min: number
          id: string
          notes: string | null
          patient_id: string
          patient_informed_at: string | null
          pg_id: string
          planned_stage_id: string | null
          purpose: string
          rescheduled_from_id: string | null
          starts_at: string
          status: string
          status_changed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          case_id?: string | null
          created_at?: string
          deleted_at?: string | null
          duration_min: number
          id?: string
          notes?: string | null
          patient_id: string
          patient_informed_at?: string | null
          pg_id?: string
          planned_stage_id?: string | null
          purpose?: string
          rescheduled_from_id?: string | null
          starts_at: string
          status?: string
          status_changed_at?: string | null
          updated_at?: string
        }
        Update: {
          case_id?: string | null
          created_at?: string
          deleted_at?: string | null
          duration_min?: number
          id?: string
          notes?: string | null
          patient_id?: string
          patient_informed_at?: string | null
          pg_id?: string
          planned_stage_id?: string | null
          purpose?: string
          rescheduled_from_id?: string | null
          starts_at?: string
          status?: string
          status_changed_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_case_same_patient"
            columns: ["case_id", "patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["case_id", "patient_id", "pg_id"]
          },
          {
            foreignKeyName: "appointment_case_same_patient"
            columns: ["case_id", "patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "patient_case"
            referencedColumns: ["id", "patient_id", "pg_id"]
          },
          {
            foreignKeyName: "appointment_case_same_patient"
            columns: ["case_id", "patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["case_id", "patient_id", "pg_id"]
          },
          {
            foreignKeyName: "appointment_patient_same_pg"
            columns: ["patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "patient"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "appointment_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_planned_stage_id_fkey"
            columns: ["planned_stage_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["current_stage_id"]
          },
          {
            foreignKeyName: "appointment_planned_stage_id_fkey"
            columns: ["planned_stage_id"]
            isOneToOne: false
            referencedRelation: "logbook_entry"
            referencedColumns: ["stage_id"]
          },
          {
            foreignKeyName: "appointment_planned_stage_id_fkey"
            columns: ["planned_stage_id"]
            isOneToOne: false
            referencedRelation: "stage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_rescheduled_from_same_pg"
            columns: ["rescheduled_from_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "appointment"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "appointment_rescheduled_from_same_pg"
            columns: ["rescheduled_from_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "appointment_overview"
            referencedColumns: ["appointment_id", "pg_id"]
          },
        ]
      }
      case_type: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          specialty_id: string
          tooth_required: boolean
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          specialty_id: string
          tooth_required?: boolean
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          specialty_id?: string
          tooth_required?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "case_type_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["specialty_id"]
          },
          {
            foreignKeyName: "case_type_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "specialty"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          created_at: string
          id: string
          message: string
          pg_id: string
          screen: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          pg_id?: string
          screen?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          pg_id?: string
          screen?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      file: {
        Row: {
          captured_on: string
          case_id: string
          created_at: string
          deleted_at: string | null
          id: string
          kind: string
          label: string | null
          mime_type: string
          original_name: string | null
          pending_visit_id: string | null
          pg_id: string
          size_bytes: number
          stage_id: string | null
          storage_path: string
          thumb_path: string | null
          updated_at: string
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          captured_on?: string
          case_id: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind: string
          label?: string | null
          mime_type: string
          original_name?: string | null
          pending_visit_id?: string | null
          pg_id?: string
          size_bytes: number
          stage_id?: string | null
          storage_path: string
          thumb_path?: string | null
          updated_at?: string
          visit_id?: string | null
        }
        Update: {
          captured_on?: string
          case_id?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: string
          label?: string | null
          mime_type?: string
          original_name?: string | null
          pending_visit_id?: string | null
          pg_id?: string
          size_bytes?: number
          stage_id?: string | null
          storage_path?: string
          thumb_path?: string | null
          updated_at?: string
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "file_case_same_pg"
            columns: ["case_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["case_id", "pg_id"]
          },
          {
            foreignKeyName: "file_case_same_pg"
            columns: ["case_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "patient_case"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "file_case_same_pg"
            columns: ["case_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["case_id", "pg_id"]
          },
          {
            foreignKeyName: "file_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "file_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["current_stage_id"]
          },
          {
            foreignKeyName: "file_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "logbook_entry"
            referencedColumns: ["stage_id"]
          },
          {
            foreignKeyName: "file_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "file_visit_same_case"
            columns: ["visit_id", "case_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "visit"
            referencedColumns: ["id", "case_id", "pg_id"]
          },
        ]
      }
      message_log: {
        Row: {
          appointment_id: string
          channel: string
          created_at: string
          for_starts_at: string
          id: string
          kind: string
          pg_id: string
          reminder: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          channel?: string
          created_at?: string
          for_starts_at: string
          id?: string
          kind: string
          pg_id?: string
          reminder?: string | null
          status?: string
        }
        Update: {
          appointment_id?: string
          channel?: string
          created_at?: string
          for_starts_at?: string
          id?: string
          kind?: string
          pg_id?: string
          reminder?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_log_appointment_same_pg"
            columns: ["appointment_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "appointment"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "message_log_appointment_same_pg"
            columns: ["appointment_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "appointment_overview"
            referencedColumns: ["appointment_id", "pg_id"]
          },
          {
            foreignKeyName: "message_log_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      modifier: {
        Row: {
          case_type_id: string
          code: string
          created_at: string
          group_label: string
          id: string
          is_placeholder: boolean
          label: string
          override_duration_min: number | null
          override_gap_max_days: number | null
          override_gap_min_days: number | null
          override_next_stage_id: string | null
          sort_order: number
          stage_id: string | null
        }
        ComputedFields: never
        Insert: {
          case_type_id: string
          code: string
          created_at?: string
          group_label: string
          id?: string
          is_placeholder?: boolean
          label: string
          override_duration_min?: number | null
          override_gap_max_days?: number | null
          override_gap_min_days?: number | null
          override_next_stage_id?: string | null
          sort_order?: number
          stage_id?: string | null
        }
        Update: {
          case_type_id?: string
          code?: string
          created_at?: string
          group_label?: string
          id?: string
          is_placeholder?: boolean
          label?: string
          override_duration_min?: number | null
          override_gap_max_days?: number | null
          override_gap_min_days?: number | null
          override_next_stage_id?: string | null
          sort_order?: number
          stage_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "modifier_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "modifier_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "case_type"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modifier_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "logbook_entry"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "modifier_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "modifier_next_stage_same_case_type"
            columns: ["override_next_stage_id", "case_type_id"]
            isOneToOne: false
            referencedRelation: "stage"
            referencedColumns: ["id", "case_type_id"]
          },
          {
            foreignKeyName: "modifier_stage_same_case_type"
            columns: ["stage_id", "case_type_id"]
            isOneToOne: false
            referencedRelation: "stage"
            referencedColumns: ["id", "case_type_id"]
          },
        ]
      }
      patient: {
        Row: {
          age: number | null
          created_at: string
          deleted_at: string | null
          full_name: string
          id: string
          notes: string | null
          opd_number: string | null
          pg_id: string
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          created_at?: string
          deleted_at?: string | null
          full_name: string
          id?: string
          notes?: string | null
          opd_number?: string | null
          pg_id?: string
          phone: string
          updated_at?: string
        }
        Update: {
          age?: number | null
          created_at?: string
          deleted_at?: string | null
          full_name?: string
          id?: string
          notes?: string | null
          opd_number?: string | null
          pg_id?: string
          phone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_case: {
        Row: {
          case_type_id: string
          completed_at: string | null
          created_at: string
          current_stage_id: string | null
          deleted_at: string | null
          id: string
          is_special: boolean
          notes: string | null
          patient_id: string
          pg_id: string
          started_on: string
          status: string
          tooth: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          case_type_id: string
          completed_at?: string | null
          created_at?: string
          current_stage_id?: string | null
          deleted_at?: string | null
          id?: string
          is_special?: boolean
          notes?: string | null
          patient_id: string
          pg_id?: string
          started_on?: string
          status?: string
          tooth?: string | null
          updated_at?: string
        }
        Update: {
          case_type_id?: string
          completed_at?: string | null
          created_at?: string
          current_stage_id?: string | null
          deleted_at?: string | null
          id?: string
          is_special?: boolean
          notes?: string | null
          patient_id?: string
          pg_id?: string
          started_on?: string
          status?: string
          tooth?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_case_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "patient_case_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "case_type"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_case_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "logbook_entry"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "patient_case_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "patient_case_patient_same_pg"
            columns: ["patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "patient"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "patient_case_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_case_stage_same_case_type"
            columns: ["current_stage_id", "case_type_id"]
            isOneToOne: false
            referencedRelation: "stage"
            referencedColumns: ["id", "case_type_id"]
          },
        ]
      }
      payment: {
        Row: {
          access_from: string | null
          access_until: string | null
          amount_paise: number
          created_at: string
          currency: string
          id: string
          order_id: string | null
          paid_at: string | null
          payment_id: string | null
          pg_id: string
          plan: string
          provider: string
          receipt: string | null
          status: string
          subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_from?: string | null
          access_until?: string | null
          amount_paise: number
          created_at?: string
          currency?: string
          id?: string
          order_id?: string | null
          paid_at?: string | null
          payment_id?: string | null
          pg_id: string
          plan: string
          provider?: string
          receipt?: string | null
          status?: string
          subscription_id?: string | null
        }
        Update: {
          access_from?: string | null
          access_until?: string | null
          amount_paise?: number
          created_at?: string
          currency?: string
          id?: string
          order_id?: string | null
          paid_at?: string | null
          payment_id?: string | null
          pg_id?: string
          plan?: string
          provider?: string
          receipt?: string | null
          status?: string
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscription"
            referencedColumns: ["subscription_id"]
          },
        ]
      }
      pg_blocked_time: {
        Row: {
          created_at: string
          deleted_at: string | null
          end_time: string | null
          ends_at: string | null
          id: string
          kind: string
          label: string
          pg_id: string
          start_time: string | null
          starts_at: string | null
          updated_at: string
          weekday: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          end_time?: string | null
          ends_at?: string | null
          id?: string
          kind: string
          label: string
          pg_id?: string
          start_time?: string | null
          starts_at?: string | null
          updated_at?: string
          weekday?: number | null
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          end_time?: string | null
          ends_at?: string | null
          id?: string
          kind?: string
          label?: string
          pg_id?: string
          start_time?: string | null
          starts_at?: string | null
          updated_at?: string
          weekday?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pg_blocked_time_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      pg_case_type_target: {
        Row: {
          case_type_id: string
          created_at: string
          id: string
          pg_id: string
          target: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          case_type_id: string
          created_at?: string
          id?: string
          pg_id?: string
          target: number
          updated_at?: string
        }
        Update: {
          case_type_id?: string
          created_at?: string
          id?: string
          pg_id?: string
          target?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pg_case_type_target_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "pg_case_type_target_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "case_type"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pg_case_type_target_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "logbook_entry"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "pg_case_type_target_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "pg_case_type_target_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      pg_modifier_override: {
        Row: {
          created_at: string
          duration_min: number | null
          gap_max_days: number | null
          gap_min_days: number | null
          id: string
          modifier_id: string
          pg_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_min?: number | null
          gap_max_days?: number | null
          gap_min_days?: number | null
          id?: string
          modifier_id: string
          pg_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_min?: number | null
          gap_max_days?: number | null
          gap_min_days?: number | null
          id?: string
          modifier_id?: string
          pg_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pg_modifier_override_modifier_id_fkey"
            columns: ["modifier_id"]
            isOneToOne: false
            referencedRelation: "modifier"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pg_modifier_override_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      pg_preferences: {
        Row: {
          created_at: string
          pg_id: string
          reminder_timing: string
          scheduling_mode: string
          slot_step_min: number
          updated_at: string
          working_hours: NonNullable<Json>
          wrap_up_reminded_on: string | null
          wrap_up_reminder_time: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          pg_id?: string
          reminder_timing?: string
          scheduling_mode?: string
          slot_step_min?: number
          updated_at?: string
          working_hours?: NonNullable<Json>
          wrap_up_reminded_on?: string | null
          wrap_up_reminder_time?: string | null
        }
        Update: {
          created_at?: string
          pg_id?: string
          reminder_timing?: string
          scheduling_mode?: string
          slot_step_min?: number
          updated_at?: string
          working_hours?: NonNullable<Json>
          wrap_up_reminded_on?: string | null
          wrap_up_reminder_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pg_preferences_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: true
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      pg_profile: {
        Row: {
          college: string
          created_at: string
          full_name: string
          guide_seen_at: string | null
          id: string
          onboarded_at: string
          specialty_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          college: string
          created_at?: string
          full_name: string
          guide_seen_at?: string | null
          id: string
          onboarded_at?: string
          specialty_id: string
          updated_at?: string
        }
        Update: {
          college?: string
          created_at?: string
          full_name?: string
          guide_seen_at?: string | null
          id?: string
          onboarded_at?: string
          specialty_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pg_profile_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["specialty_id"]
          },
          {
            foreignKeyName: "pg_profile_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "specialty"
            referencedColumns: ["id"]
          },
        ]
      }
      pg_special_case_target: {
        Row: {
          created_at: string
          id: string
          pg_id: string
          specialty_id: string
          target: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pg_id?: string
          specialty_id: string
          target: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          pg_id?: string
          specialty_id?: string
          target?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pg_special_case_target_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pg_special_case_target_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["specialty_id"]
          },
          {
            foreignKeyName: "pg_special_case_target_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "specialty"
            referencedColumns: ["id"]
          },
        ]
      }
      pg_stage_override: {
        Row: {
          created_at: string
          duration_min: number | null
          gap_max_days: number | null
          gap_min_days: number | null
          id: string
          partial_gap_max_days: number | null
          partial_gap_min_days: number | null
          pg_id: string
          stage_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_min?: number | null
          gap_max_days?: number | null
          gap_min_days?: number | null
          id?: string
          partial_gap_max_days?: number | null
          partial_gap_min_days?: number | null
          pg_id?: string
          stage_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_min?: number | null
          gap_max_days?: number | null
          gap_min_days?: number | null
          id?: string
          partial_gap_max_days?: number | null
          partial_gap_min_days?: number | null
          pg_id?: string
          stage_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pg_stage_override_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pg_stage_override_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["current_stage_id"]
          },
          {
            foreignKeyName: "pg_stage_override_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "logbook_entry"
            referencedColumns: ["stage_id"]
          },
          {
            foreignKeyName: "pg_stage_override_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stage"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscription: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_success_at: string | null
          p256dh: string
          pg_id: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_success_at?: string | null
          p256dh: string
          pg_id?: string
          user_agent?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_success_at?: string | null
          p256dh?: string
          pg_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_subscription_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      specialty: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      stage: {
        Row: {
          case_type_id: string
          code: string
          created_at: string
          default_duration_min: number
          default_gap_max_days: number | null
          default_gap_min_days: number | null
          id: string
          is_placeholder: boolean
          name: string
          next_stage_on_complete_id: string | null
          next_stage_on_partial_id: string | null
          partial_gap_max_days: number | null
          partial_gap_min_days: number | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          case_type_id: string
          code: string
          created_at?: string
          default_duration_min: number
          default_gap_max_days?: number | null
          default_gap_min_days?: number | null
          id?: string
          is_placeholder?: boolean
          name: string
          next_stage_on_complete_id?: string | null
          next_stage_on_partial_id?: string | null
          partial_gap_max_days?: number | null
          partial_gap_min_days?: number | null
          sort_order: number
        }
        Update: {
          case_type_id?: string
          code?: string
          created_at?: string
          default_duration_min?: number
          default_gap_max_days?: number | null
          default_gap_min_days?: number | null
          id?: string
          is_placeholder?: boolean
          name?: string
          next_stage_on_complete_id?: string | null
          next_stage_on_partial_id?: string | null
          partial_gap_max_days?: number | null
          partial_gap_min_days?: number | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "stage_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "stage_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "case_type"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stage_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "logbook_entry"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "stage_case_type_id_fkey"
            columns: ["case_type_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["case_type_id"]
          },
          {
            foreignKeyName: "stage_next_on_complete_same_case_type"
            columns: ["next_stage_on_complete_id", "case_type_id"]
            isOneToOne: false
            referencedRelation: "stage"
            referencedColumns: ["id", "case_type_id"]
          },
          {
            foreignKeyName: "stage_next_on_partial_same_case_type"
            columns: ["next_stage_on_partial_id", "case_type_id"]
            isOneToOne: false
            referencedRelation: "stage"
            referencedColumns: ["id", "case_type_id"]
          },
        ]
      }
      subscription: {
        Row: {
          amount_paise: number
          created_at: string
          current_end: string | null
          id: string
          pg_id: string
          plan: string
          status: string
          status_at: string
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          created_at?: string
          current_end?: string | null
          id?: string
          pg_id: string
          plan: string
          status?: string
          status_at?: string
          subscription_id: string
        }
        Update: {
          amount_paise?: number
          created_at?: string
          current_end?: string | null
          id?: string
          pg_id?: string
          plan?: string
          status?: string
          status_at?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      visit: {
        Row: {
          appointment_id: string | null
          case_id: string
          created_at: string
          deleted_at: string | null
          id: string
          modifier_id: string | null
          next_appointment_id: string | null
          next_stage_id: string | null
          note: string | null
          other_work: string | null
          outcome: string | null
          pg_id: string
          updated_at: string
          visit_date: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          case_id: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          modifier_id?: string | null
          next_appointment_id?: string | null
          next_stage_id?: string | null
          note?: string | null
          other_work?: string | null
          outcome?: string | null
          pg_id?: string
          updated_at?: string
          visit_date?: string
        }
        Update: {
          appointment_id?: string | null
          case_id?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          modifier_id?: string | null
          next_appointment_id?: string | null
          next_stage_id?: string | null
          note?: string | null
          other_work?: string | null
          outcome?: string | null
          pg_id?: string
          updated_at?: string
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "visit_appointment_same_pg"
            columns: ["appointment_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "appointment"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "visit_appointment_same_pg"
            columns: ["appointment_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "appointment_overview"
            referencedColumns: ["appointment_id", "pg_id"]
          },
          {
            foreignKeyName: "visit_case_same_pg"
            columns: ["case_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["case_id", "pg_id"]
          },
          {
            foreignKeyName: "visit_case_same_pg"
            columns: ["case_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "patient_case"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "visit_case_same_pg"
            columns: ["case_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["case_id", "pg_id"]
          },
          {
            foreignKeyName: "visit_modifier_id_fkey"
            columns: ["modifier_id"]
            isOneToOne: false
            referencedRelation: "modifier"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_next_appointment_same_pg"
            columns: ["next_appointment_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "appointment"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "visit_next_appointment_same_pg"
            columns: ["next_appointment_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "appointment_overview"
            referencedColumns: ["appointment_id", "pg_id"]
          },
          {
            foreignKeyName: "visit_next_stage_id_fkey"
            columns: ["next_stage_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["current_stage_id"]
          },
          {
            foreignKeyName: "visit_next_stage_id_fkey"
            columns: ["next_stage_id"]
            isOneToOne: false
            referencedRelation: "logbook_entry"
            referencedColumns: ["stage_id"]
          },
          {
            foreignKeyName: "visit_next_stage_id_fkey"
            columns: ["next_stage_id"]
            isOneToOne: false
            referencedRelation: "stage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_stage: {
        Row: {
          created_at: string
          id: string
          outcome: string | null
          pg_id: string
          sort_order: number
          stage_id: string
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          outcome?: string | null
          pg_id?: string
          sort_order?: number
          stage_id: string
          updated_at?: string
          visit_id: string
        }
        Update: {
          created_at?: string
          id?: string
          outcome?: string | null
          pg_id?: string
          sort_order?: number
          stage_id?: string
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visit_stage_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_stage_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["current_stage_id"]
          },
          {
            foreignKeyName: "visit_stage_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "logbook_entry"
            referencedColumns: ["stage_id"]
          },
          {
            foreignKeyName: "visit_stage_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_stage_visit_same_pg"
            columns: ["visit_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "visit"
            referencedColumns: ["id", "pg_id"]
          },
        ]
      }
    }
    Views: {
      appointment_overview: {
        Row: {
          appointment_id: string | null
          case_id: string | null
          case_status: string | null
          case_type_name: string | null
          duration_min: number | null
          patient_id: string | null
          patient_name: string | null
          patient_phone: string | null
          pg_id: string | null
          purpose: string | null
          stage_name: string | null
          starts_at: string | null
          status: string | null
          tooth: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "appointment_case_same_patient"
            columns: ["case_id", "patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["case_id", "patient_id", "pg_id"]
          },
          {
            foreignKeyName: "appointment_case_same_patient"
            columns: ["case_id", "patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "patient_case"
            referencedColumns: ["id", "patient_id", "pg_id"]
          },
          {
            foreignKeyName: "appointment_case_same_patient"
            columns: ["case_id", "patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["case_id", "patient_id", "pg_id"]
          },
          {
            foreignKeyName: "appointment_patient_same_pg"
            columns: ["patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "patient"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "appointment_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      case_overview: {
        Row: {
          case_id: string | null
          case_type_id: string | null
          case_type_name: string | null
          completed_at: string | null
          created_at: string | null
          current_stage_id: string | null
          current_stage_name: string | null
          is_special: boolean | null
          last_appointment_at: string | null
          last_appointment_id: string | null
          last_appointment_purpose: string | null
          last_appointment_status: string | null
          next_appointment_at: string | null
          next_appointment_duration_min: number | null
          next_appointment_id: string | null
          next_appointment_purpose: string | null
          next_appointment_status: string | null
          patient_age: number | null
          patient_id: string | null
          patient_name: string | null
          patient_opd_number: string | null
          patient_phone: string | null
          pg_id: string | null
          started_on: string | null
          status: string | null
          tooth: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "patient_case_patient_same_pg"
            columns: ["patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "patient"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "patient_case_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      logbook_entry: {
        Row: {
          case_id: string | null
          case_type_id: string | null
          case_type_name: string | null
          entry_id: string | null
          is_special: boolean | null
          opd_number: string | null
          outcome: string | null
          patient_id: string | null
          patient_name: string | null
          pg_id: string | null
          specialty_id: string | null
          stage_id: string | null
          stage_name: string | null
          stage_sort: number | null
          tooth: string | null
          visit_created_at: string | null
          visit_date: string | null
          visit_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "case_type_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "progress_case"
            referencedColumns: ["specialty_id"]
          },
          {
            foreignKeyName: "case_type_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "specialty"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_stage_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      progress_case: {
        Row: {
          case_id: string | null
          case_type_id: string | null
          case_type_name: string | null
          case_type_sort: number | null
          completed_on: string | null
          is_special: boolean | null
          patient_id: string | null
          pg_id: string | null
          specialty_id: string | null
          specialty_name: string | null
          started_on: string | null
          status: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "patient_case_patient_same_pg"
            columns: ["patient_id", "pg_id"]
            isOneToOne: false
            referencedRelation: "patient"
            referencedColumns: ["id", "pg_id"]
          },
          {
            foreignKeyName: "patient_case_pg_id_fkey"
            columns: ["pg_id"]
            isOneToOne: false
            referencedRelation: "pg_profile"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_file: {
        Args: {
          p_case_id: string
          p_id: string
          p_kind: string
          p_label?: string
          p_mime_type: string
          p_original_name?: string
          p_size_bytes: number
          p_storage_path: string
          p_thumb_path?: string
          p_visit_id?: string
        }
        Returns: string
      }
      assert_stage_in_case: {
        Args: { p_case_id: string; p_column: string; p_stage_id: string }
        Returns: undefined
      }
      create_patient_with_case: {
        Args: {
          p_age?: number
          p_case_id: string
          p_case_type_id: string
          p_full_name: string
          p_opd_number?: string
          p_patient_id: string
          p_phone: string
          p_stage_id: string
          p_tooth?: string
        }
        Returns: string
      }
      ist_today: { Args: Record<PropertyKey, never>; Returns: string }
      my_access: {
        Args: Record<PropertyKey, never>
        Returns: {
          free_access: boolean
          paid_until: string
          paywall: boolean
        }[]
      }
      record_visit: {
        Args: {
          p_case_id: string
          p_complete_case: boolean
          p_modifier_id?: string
          p_new_visit_id: string
          p_next_appointment_id?: string
          p_next_duration_min?: number
          p_next_stage_id?: string
          p_next_starts_at?: string
          p_note?: string
          p_other_work?: string
          p_outcome: string
          p_stage_ids: string[]
          p_visit_date?: string
        }
        Returns: Json
      }
      reschedule_appointment: {
        Args: {
          p_appointment_id: string
          p_duration_min: number
          p_new_id: string
          p_starts_at: string
        }
        Returns: string
      }
      save_push_subscription: {
        Args: {
          p_auth: string
          p_endpoint: string
          p_p256dh: string
          p_user_agent?: string
        }
        Returns: undefined
      }
      start_case: {
        Args: {
          p_case_id: string
          p_case_type_id: string
          p_patient_id: string
          p_stage_id: string
          p_tooth?: string
        }
        Returns: string
      }
      wrap_up_reminders_due: {
        Args: { p_now?: string; p_secret: string }
        Returns: {
          auth: string
          endpoint: string
          p256dh: string
          pg_id: string
          to_update: number
        }[]
      }
      wrap_up_reminders_sent: {
        Args: {
          p_gone_endpoints: string[]
          p_now?: string
          p_ok_endpoints: string[]
          p_pg_ids: string[]
          p_secret: string
        }
        Returns: undefined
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
