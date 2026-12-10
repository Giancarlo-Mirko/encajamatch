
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
            "carreras": {
                  Row: {
                    "nombre": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "nombre": string,"slug": string
                  }
                  Update: {
                    "nombre"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"estudiantes": {
                  Row: {
                    "bloques": (string)[],"carrera": string | null,"ciclo": number | null,"consentimiento_cv_en": string | null,"cv_path": string | null,"cv_texto": string | null,"embedding": string | null,"embedding_estado": Database["public"]['Enums']["estado_embedding"],"embedding_modelo": string | null,"habilidades": (string)[],"horas_disponibles": number | null,"id": string,"modalidades": (Database["public"]['Enums']["modalidad"])[],"presentacion": string | null,"tipos_buscados": (Database["public"]['Enums']["tipo_oferta"])[],"ubigeo": string | null,"visible_para_organizaciones": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "bloques"?: (string)[],"carrera"?: string | null,"ciclo"?: number | null,"consentimiento_cv_en"?: string | null,"cv_path"?: string | null,"cv_texto"?: string | null,"embedding"?: string | null,"embedding_estado"?: Database["public"]['Enums']["estado_embedding"],"embedding_modelo"?: string | null,"habilidades"?: (string)[],"horas_disponibles"?: number | null,"id": string,"modalidades"?: (Database["public"]['Enums']["modalidad"])[],"presentacion"?: string | null,"tipos_buscados"?: (Database["public"]['Enums']["tipo_oferta"])[],"ubigeo"?: string | null,"visible_para_organizaciones"?: boolean
                  }
                  Update: {
                    "bloques"?: (string)[],"carrera"?: string | null,"ciclo"?: number | null,"consentimiento_cv_en"?: string | null,"cv_path"?: string | null,"cv_texto"?: string | null,"embedding"?: string | null,"embedding_estado"?: Database["public"]['Enums']["estado_embedding"],"embedding_modelo"?: string | null,"habilidades"?: (string)[],"horas_disponibles"?: number | null,"id"?: string,"modalidades"?: (Database["public"]['Enums']["modalidad"])[],"presentacion"?: string | null,"tipos_buscados"?: (Database["public"]['Enums']["tipo_oferta"])[],"ubigeo"?: string | null,"visible_para_organizaciones"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "estudiantes_carrera_fkey"
      columns: ["carrera"]
isOneToOne: false
      referencedRelation: "carreras"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "estudiantes_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "estudiantes_ubigeo_fkey"
      columns: ["ubigeo"]
isOneToOne: false
      referencedRelation: "ubigeos"
      referencedColumns: ["codigo"]
    }
                  ]
                },"explicaciones": {
                  Row: {
                    "creado_en": string,"estudiante_id": string,"oferta_id": string,"texto": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"estudiante_id": string,"oferta_id": string,"texto": string
                  }
                  Update: {
                    "creado_en"?: string,"estudiante_id"?: string,"oferta_id"?: string,"texto"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "explicaciones_estudiante_id_fkey"
      columns: ["estudiante_id"]
isOneToOne: false
      referencedRelation: "estudiantes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "explicaciones_oferta_id_fkey"
      columns: ["oferta_id"]
isOneToOne: false
      referencedRelation: "ofertas"
      referencedColumns: ["id"]
    }
                  ]
                },"habilidades": {
                  Row: {
                    "nombre": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "nombre": string,"slug": string
                  }
                  Update: {
                    "nombre"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ofertas": {
                  Row: {
                    "actividades": string | null,"actualizado_en": string,"beneficios": string | null,"bloques": (string)[],"carreras": (string)[],"ciclo_min": number,"creado_en": string,"dias_presenciales": number | null,"direccion": string | null,"duracion_meses": number | null,"embedding": string | null,"embedding_estado": Database["public"]['Enums']["estado_embedding"],"embedding_modelo": string | null,"estado": Database["public"]['Enums']["estado_oferta"],"fecha_inicio": string | null,"fecha_limite": string | null,"habilidades_deseables": (string)[],"habilidades_obligatorias": (string)[],"horas_semana": number | null,"id": string,"modalidad": Database["public"]['Enums']["modalidad"] | null,"organizacion_id": string,"responsabilidades": string | null,"subvencion": number | null,"tipo": Database["public"]['Enums']["tipo_oferta"] | null,"titulo": string,"ubigeo": string | null,"vacantes": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actividades"?: string | null,"actualizado_en"?: string,"beneficios"?: string | null,"bloques"?: (string)[],"carreras"?: (string)[],"ciclo_min"?: number,"creado_en"?: string,"dias_presenciales"?: number | null,"direccion"?: string | null,"duracion_meses"?: number | null,"embedding"?: string | null,"embedding_estado"?: Database["public"]['Enums']["estado_embedding"],"embedding_modelo"?: string | null,"estado"?: Database["public"]['Enums']["estado_oferta"],"fecha_inicio"?: string | null,"fecha_limite"?: string | null,"habilidades_deseables"?: (string)[],"habilidades_obligatorias"?: (string)[],"horas_semana"?: number | null,"id"?: string,"modalidad"?: Database["public"]['Enums']["modalidad"] | null,"organizacion_id": string,"responsabilidades"?: string | null,"subvencion"?: number | null,"tipo"?: Database["public"]['Enums']["tipo_oferta"] | null,"titulo": string,"ubigeo"?: string | null,"vacantes"?: number
                  }
                  Update: {
                    "actividades"?: string | null,"actualizado_en"?: string,"beneficios"?: string | null,"bloques"?: (string)[],"carreras"?: (string)[],"ciclo_min"?: number,"creado_en"?: string,"dias_presenciales"?: number | null,"direccion"?: string | null,"duracion_meses"?: number | null,"embedding"?: string | null,"embedding_estado"?: Database["public"]['Enums']["estado_embedding"],"embedding_modelo"?: string | null,"estado"?: Database["public"]['Enums']["estado_oferta"],"fecha_inicio"?: string | null,"fecha_limite"?: string | null,"habilidades_deseables"?: (string)[],"habilidades_obligatorias"?: (string)[],"horas_semana"?: number | null,"id"?: string,"modalidad"?: Database["public"]['Enums']["modalidad"] | null,"organizacion_id"?: string,"responsabilidades"?: string | null,"subvencion"?: number | null,"tipo"?: Database["public"]['Enums']["tipo_oferta"] | null,"titulo"?: string,"ubigeo"?: string | null,"vacantes"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ofertas_organizacion_id_fkey"
      columns: ["organizacion_id"]
isOneToOne: false
      referencedRelation: "organizaciones"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ofertas_ubigeo_fkey"
      columns: ["ubigeo"]
isOneToOne: false
      referencedRelation: "ubigeos"
      referencedColumns: ["codigo"]
    }
                  ]
                },"organizaciones": {
                  Row: {
                    "compromiso_datos_en": string,"creado_en": string,"descripcion": string | null,"id": string,"nombre": string,"ruc": string | null,"tipo": Database["public"]['Enums']["tipo_organizacion"],"verificada": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "compromiso_datos_en": string,"creado_en"?: string,"descripcion"?: string | null,"id": string,"nombre": string,"ruc"?: string | null,"tipo": Database["public"]['Enums']["tipo_organizacion"],"verificada"?: boolean
                  }
                  Update: {
                    "compromiso_datos_en"?: string,"creado_en"?: string,"descripcion"?: string | null,"id"?: string,"nombre"?: string,"ruc"?: string | null,"tipo"?: Database["public"]['Enums']["tipo_organizacion"],"verificada"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "organizaciones_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"perfiles": {
                  Row: {
                    "creado_en": string,"id": string,"nombre": string,"rol": Database["public"]['Enums']["rol"]
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"id": string,"nombre": string,"rol": Database["public"]['Enums']["rol"]
                  }
                  Update: {
                    "creado_en"?: string,"id"?: string,"nombre"?: string,"rol"?: Database["public"]['Enums']["rol"]
                  }
                  Relationships: [
                    
                  ]
                },"postulaciones": {
                  Row: {
                    "creado_en": string,"estado": Database["public"]['Enums']["estado_postulacion"],"estudiante_id": string,"id": string,"oferta_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"estado"?: Database["public"]['Enums']["estado_postulacion"],"estudiante_id": string,"id"?: string,"oferta_id": string
                  }
                  Update: {
                    "creado_en"?: string,"estado"?: Database["public"]['Enums']["estado_postulacion"],"estudiante_id"?: string,"id"?: string,"oferta_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "postulaciones_estudiante_id_fkey"
      columns: ["estudiante_id"]
isOneToOne: false
      referencedRelation: "estudiantes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "postulaciones_oferta_id_fkey"
      columns: ["oferta_id"]
isOneToOne: false
      referencedRelation: "ofertas"
      referencedColumns: ["id"]
    }
                  ]
                },"ubigeos": {
                  Row: {
                    "busqueda": string,"codigo": string,"departamento": string,"distrito": string,"provincia": string
                  }
                  ComputedFields: never
                  Insert: {
                    "busqueda": string,"codigo": string,"departamento": string,"distrito": string,"provincia": string
                  }
                  Update: {
                    "busqueda"?: string,"codigo"?: string,"departamento"?: string,"distrito"?: string,"provincia"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_despublicar_oferta":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_verificar_organizacion":
{ Args: { "p_id": string }; Returns: undefined
                           },
"bloques_validos":
{ Args: { "b": (string)[] }; Returns: boolean
                           },
"es_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"hoy_en_lima":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mi_rol":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["rol"]
                           },
"organizacion_verificada":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"postulo_a_mis_ofertas":
{ Args: { "p_estudiante": string }; Returns: boolean
                           },
"similitud_estudiantes":
{ Args: { "p_oferta": string }; Returns: {
              "estudiante_id": string,"similitud": number
            }[]
                           },
"similitud_ofertas":
{ Args: { "p_estudiante": string }; Returns: {
              "oferta_id": string,"similitud": number
            }[]
                           }
          }
          Enums: {
            "estado_embedding": "pendiente"|"listo"|"error","estado_oferta": "borrador"|"publicada"|"cerrada"|"despublicada","estado_postulacion": "enviada"|"en_revision"|"aceptada"|"rechazada","modalidad": "presencial"|"remoto"|"hibrido","rol": "estudiante"|"organizacion"|"admin","tipo_oferta": "practica_preprofesional"|"practica_profesional"|"voluntariado","tipo_organizacion": "empresa"|"ong"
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
            "estado_embedding": ["pendiente", "listo", "error"],"estado_oferta": ["borrador", "publicada", "cerrada", "despublicada"],"estado_postulacion": ["enviada", "en_revision", "aceptada", "rechazada"],"modalidad": ["presencial", "remoto", "hibrido"],"rol": ["estudiante", "organizacion", "admin"],"tipo_oferta": ["practica_preprofesional", "practica_profesional", "voluntariado"],"tipo_organizacion": ["empresa", "ong"]
          }
        }
} as const
