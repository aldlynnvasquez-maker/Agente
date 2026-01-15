import psycopg2
import pandas as pd


DB_CONFIG = {
    "host": "localhost",
    "port": 5432,
    "database": "singlingo_db",
    "user": "postgres",
    "password": "123",
}

def get_connection():
    return psycopg2.connect(**DB_CONFIG)

# ==========================
# PROGRESO DEL USUARIO
# ==========================
def obtener_progreso_usuario(usuario_id: int) -> pd.DataFrame:
    conn = get_connection()
    query = """
        SELECT 
            p.usuario_id,
            p.sena_id,
            p.aciertos,
            p.errores,
            p.repeticiones,
            p.ultima_practica,
            p.ultima_correcta,
            p.dificultad_estimada,
            p.tiempo_respuesta,
            s.palabra,
            s.categoria,
            s.video_url
        FROM progreso p
        JOIN senas s ON s.id = p.sena_id
        WHERE p.usuario_id = %s;
    """
    df = pd.read_sql(query, conn, params=[usuario_id])
    conn.close()
    return df

# ==========================
# TODAS LAS SEÑAS
# ==========================
def obtener_todas_senas() -> pd.DataFrame:
    conn = get_connection()
    df = pd.read_sql("SELECT id, palabra, categoria, video_url FROM senas;", conn)
    conn.close()
    return df
