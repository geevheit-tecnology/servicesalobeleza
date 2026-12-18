-- Habilita Row Level Security nas tabelas criadas após 007 (bloqueia acesso direto via PostgREST anon key)
ALTER TABLE IF EXISTS public.login_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.addon_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_assistant_usages ENABLE ROW LEVEL SECURITY;
