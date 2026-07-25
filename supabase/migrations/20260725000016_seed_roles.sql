-- Migration: Seed initial roles data
-- Description: Insert default student / class_committee / admin roles
-- Table: public.roles

INSERT INTO public.roles (name, slug, description, permission_level) VALUES
  ('学生', 'student', '普通班级成员，可查看和参与', 1),
  ('班委', 'class_committee', '班级委员会成员，可管理内容', 5),
  ('管理员', 'admin', '系统管理员，拥有全部权限', 10)
ON CONFLICT (slug) DO NOTHING;
