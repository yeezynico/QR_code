-- Création de la base de l'application d'émargement.
-- Schéma documenté dans IA/back/SQL/schema-base-de-donnees.md
--
-- En local : exécuté automatiquement par le conteneur db au premier lancement
-- (base vide). Pour le rejouer : docker compose down -v, puis docker compose up.
-- Sur Supabase : à coller dans l'éditeur SQL.

-- Groupes d'élèves (pas des salles)
CREATE TABLE classes (
    id   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL UNIQUE
);

-- Admin, intervenants et étudiants
CREATE TABLE users (
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    last_name     text NOT NULL,
    first_name    text NOT NULL,
    email         text NOT NULL UNIQUE,
    password_hash text NOT NULL, -- jamais le mot de passe en clair
    role          text NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
    class_id      integer REFERENCES classes (id),
    -- un admin n'a pas de classe, un teacher ou un student en a une
    CHECK ((role = 'admin') = (class_id IS NULL))
);

-- Un cours donné à une date précise
CREATE TABLE sessions (
    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    subject    text NOT NULL,
    -- supprimer l'intervenant supprime ses sessions
    teacher_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    class_id   integer NOT NULL REFERENCES classes (id),
    start_at   timestamptz NOT NULL,
    end_at     timestamptz NOT NULL,
    CHECK (end_at > start_at)
);

-- Feuille d'émargement
CREATE TABLE attendances (
    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- supprimer la session ou l'étudiant supprime ses présences
    session_id integer NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
    student_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status     text NOT NULL CHECK (status IN ('present', 'absent', 'late')),
    signed_at  timestamptz, -- vide si l'étudiant n'a pas signé (absent)
    -- un étudiant ne signe qu'une seule fois par session
    UNIQUE (session_id, student_id)
);

-- QR codes affichés pendant une session, valables 5 minutes
CREATE TABLE qr_codes (
    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    session_id integer NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
    token      text NOT NULL UNIQUE, -- valeur aléatoire contenue dans le QR code
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL, -- created_at + 5 minutes, calculé par le back
    CHECK (expires_at > created_at)
);

-- Index sur les clés étrangères, pour accélérer les recherches
CREATE INDEX users_class_id_idx         ON users (class_id);
CREATE INDEX sessions_teacher_id_idx    ON sessions (teacher_id);
CREATE INDEX sessions_class_id_idx      ON sessions (class_id);
CREATE INDEX attendances_student_id_idx ON attendances (student_id);
CREATE INDEX qr_codes_session_id_idx    ON qr_codes (session_id);
