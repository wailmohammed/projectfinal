-- WealthOS Security Enhancements
-- 2FA Support

CREATE TABLE IF NOT EXISTS user_security (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    two_factor_enabled BOOLEAN DEFAULT false,
    two_factor_secret TEXT, -- Encrypted secret
    backup_codes TEXT[], -- Hashed backup codes
    last_login_at TIMESTAMP,
    login_ip INET,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id)
);

-- RLS Policies
ALTER TABLE user_security ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own security settings"
    ON user_security FOR ALL
    USING (user_id = auth.uid());

-- Index
CREATE INDEX idx_user_security_user ON user_security(user_id);
