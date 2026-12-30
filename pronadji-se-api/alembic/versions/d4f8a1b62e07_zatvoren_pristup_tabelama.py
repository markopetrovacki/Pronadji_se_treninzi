"""zatvoren javni pristup tabelama

Supabase svaku tabelu u šemi public otvara i preko svog javnog API-ja. Sajt to ne koristi: samo naš
backend čita bazu. Zato se ovde uključuje zaštita redova (RLS) bez ijednog pravila, pa preko tog
API-ja niko ne vidi ništa. Backend radi kao vlasnik tabela i za njega se ništa ne menja.
Na bazi na tvom računaru ovo nema vidljivog efekta.

Kad praviš novu tabelu, dodaj u njenu migraciju: op.execute("ALTER TABLE ime ENABLE ROW LEVEL SECURITY")

Revision ID: d4f8a1b62e07
Revises: c7e2b84f1a35
Create Date: 2026-12-30 18:30:00

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'd4f8a1b62e07'
down_revision: Union[str, Sequence[str], None] = 'c7e2b84f1a35'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ALL_TABLES = """
DO $$
DECLARE item record;
BEGIN
    FOR item IN
        SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tableowner = current_user
    LOOP
        EXECUTE format('ALTER TABLE public.%I {action} ROW LEVEL SECURITY', item.tablename);
    END LOOP;
END $$
"""

# Uloge anon i authenticated postoje samo na Supabase-u. Drugi red važi i za tabele koje tek dolaze.
CLOSE_API = """
DO $$
DECLARE role_name text;
BEGIN
    FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
        EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', role_name);
        EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', role_name);
        EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', role_name);
        EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', role_name);
    END LOOP;
END $$
"""


def upgrade() -> None:
    op.execute(ALL_TABLES.replace("{action}", "ENABLE"))
    op.execute(CLOSE_API)


def downgrade() -> None:
    op.execute(ALL_TABLES.replace("{action}", "DISABLE"))
