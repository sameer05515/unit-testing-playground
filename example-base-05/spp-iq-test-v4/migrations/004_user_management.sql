CREATE TABLE IF NOT EXISTS security_question_catalog (
  id INTEGER PRIMARY KEY,
  question_text TEXT NOT NULL UNIQUE
);
INSERT INTO security_question_catalog(id, question_text) VALUES
 (1, 'What was the name of your first school?'),
 (2, 'What was the name of your childhood best friend?'),
 (3, 'What was the name of the first city you lived in?'),
 (4, 'What was your childhood nickname?'),
 (5, 'What is the first name of your oldest cousin?'),
 (6, 'What was the name of your first pet?')
ON CONFLICT (id) DO NOTHING;
CREATE TABLE IF NOT EXISTS user_security_answers (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES security_question_catalog(id),
  answer_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, question_id)
);
CREATE INDEX IF NOT EXISTS idx_user_security_answers_user ON user_security_answers(user_id);
