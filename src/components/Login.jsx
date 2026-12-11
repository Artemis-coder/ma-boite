import React, { useState } from "react";
import {
  Mail, Lock, ArrowRight, Building2, User, Download,
  Eye, EyeOff, ShieldCheck, Zap, Smartphone, Sparkles,
} from "lucide-react";
import { ConfigProvider, Card as AntCard, Form, Input, Button, Segmented, Alert, Result, Descriptions, Typography } from "antd";
import { T, alpha } from "../lib/theme";
import { buildAntdTheme } from "../lib/AntdProvider";
import { useInstallPrompt } from "../lib/useInstallPrompt";
import { ThemeToggle } from "./ThemeToggle";
import { db, resetPasswordWithToken } from "../lib/db";
import { SITE_URL } from "../lib/siteUrl";

export function Login({ onSignIn, onSignUp, onSignInWithOtp }) {
  const { canInstall, promptInstall } = useInstallPrompt();
  // Lien "mot de passe oublié" : Neon Auth renvoie vers l'app avec ?token=...
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get("token"));
  const [mode, setMode] = useState(resetToken ? "nouveau-mdp" : "connexion"); // 'connexion' | 'inscription' | 'reset' | 'otp' | 'nouveau-mdp'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [entrepriseNom, setEntrepriseNom] = useState("");
  const [nomComplet, setNomComplet] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [createdAccount, setCreatedAccount] = useState(null);

  const submit = async (e) => {
    if (e) e.preventDefault();
    setError("");
    setSuccessMsg("");
    setBusy(true);

    try {
      if (mode === "connexion") {
        const { error } = await onSignIn(email, password);
        setBusy(false);
        if (error) setError(error.message || "Identifiants incorrects ou compte introuvable.");
      } else if (mode === "inscription") {
        if (!email || !password) {
          setError("Veuillez remplir l'adresse e-mail et le mot de passe.");
          setBusy(false);
          return;
        }
        const { error } = await onSignUp(email, password, entrepriseNom, nomComplet);
        setBusy(false);
        if (error) { setError(error.message || "Une erreur est survenue lors de l'inscription."); return; }
        setCreatedAccount({ email, nomComplet });
      } else if (mode === "reset") {
        if (!email) {
          setError("Veuillez saisir votre adresse e-mail.");
          setBusy(false);
          return;
        }
        const { error } = await db.auth.resetPasswordForEmail(email, {
          redirectTo: SITE_URL,
        });
        setBusy(false);
        if (error) {
          setError(error.message || "Impossible d'envoyer l'e-mail de réinitialisation.");
        } else {
          setSuccessMsg("Un lien de réinitialisation vous a été envoyé par e-mail.");
        }
      } else if (mode === "nouveau-mdp") {
        if (password.length < 8) {
          setError("Le mot de passe doit contenir au moins 8 caractères.");
          setBusy(false);
          return;
        }
        const { error } = await resetPasswordWithToken(resetToken, password);
        setBusy(false);
        if (error) {
          setError(error.message || "Le lien a expiré ou n'est plus valide. Refaites une demande.");
        } else {
          window.history.replaceState({}, "", window.location.pathname);
          setPassword("");
          setMode("connexion");
          setSuccessMsg("Mot de passe enregistré. Vous pouvez vous connecter.");
        }
      } else if (mode === "otp") {
        if (!email) {
          setError("Veuillez saisir votre adresse e-mail.");
          setBusy(false);
          return;
        }
        const { error } = await onSignInWithOtp(email);
        setBusy(false);
        if (error) {
          setError(error.message || "Impossible d'envoyer le lien de connexion.");
        } else {
          setSuccessMsg(`Un lien de connexion a été envoyé à ${email}. Ouvrez-le pour vous connecter.`);
          setMode("connexion");
        }
      }
    } catch (err) {
      setBusy(false);
      setError("Une erreur inattendue est survenue.");
    }
  };

  if (createdAccount) {
    return (
      <div style={{ minHeight: "100vh", background: T.sidebar, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'IBM Plex Sans', sans-serif", padding: 20 }}>
        <ConfigProvider theme={buildAntdTheme(false)}>
          <AntCard style={{ width: 480, maxWidth: "100%", borderRadius: 16, boxShadow: "0 20px 40px rgba(0,0,0,0.3)" }}>
            <Result
              status="success"
              title="Compte créé avec succès !"
              subTitle={<>Bienvenue{createdAccount.nomComplet ? `, ${createdAccount.nomComplet}` : ""} ! Votre espace est prêt : connectez-vous avec <b>{createdAccount.email}</b>.</>}
              extra={
                <Button type="primary" size="large" block onClick={() => { setCreatedAccount(null); setMode("connexion"); setPassword(""); }}>
                  Accéder à la connexion
                </Button>
              }
            >
              <Descriptions size="small" column={1} bordered items={[
                { key: "id", label: "Identifiant", children: createdAccount.email },
                { key: "ent", label: "Entreprise", children: entrepriseNom || "Votre entreprise" },
              ]} />
            </Result>
          </AntCard>
        </ConfigProvider>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0B1220",
      display: "flex",
      fontFamily: "'IBM Plex Sans', sans-serif",
      color: "#fff",
      position: "relative",
      overflow: "hidden"
    }}>
      <div style={{ position: "absolute", top: 16, right: 16, zIndex: 10 }}>
        <ThemeToggle />
      </div>
      {/* Background ambient glow effect */}
      <div style={{
        position: "absolute",
        top: "-15%",
        left: "-10%",
        width: "50vw",
        height: "50vw",
        borderRadius: "50%",
        background: `radial-gradient(circle, ${alpha(T.gold, 10)} 0%, transparent 70%)`,
        pointerEvents: "none",
        filter: "blur(60px)"
      }} />
      <div style={{
        position: "absolute",
        bottom: "-15%",
        right: "-10%",
        width: "50vw",
        height: "50vw",
        borderRadius: "50%",
        background: `radial-gradient(circle, ${alpha(T.teal, 10)} 0%, transparent 70%)`,
        pointerEvents: "none",
        filter: "blur(60px)"
      }} />

      {/* Main container grid */}
      <div style={{
        display: "flex",
        width: "100%",
        minHeight: "100vh",
        zIndex: 1
      }}>

        {/* LEFT PANEL: Branding & Showcase (Desktop) */}
        <div className="login-hero-panel" style={{
          flex: 1.2,
          padding: "60px 80px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          borderRight: "1px solid rgba(255, 255, 255, 0.08)",
          background: "linear-gradient(135deg, rgba(22, 33, 58, 0.95) 0%, rgba(15, 23, 42, 0.98) 100%)",
          position: "relative",
          boxSizing: "border-box"
        }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: `linear-gradient(135deg, ${T.gold} 0%, #B5D91F 100%)`,
              display: "flex", alignItems: "center", justifyContent: "center",
               boxShadow: `0 4px 14px ${alpha(T.gold, 27)}`, fontWeight: 700, fontSize: 20, color: T.goldFg
            }}>
              M
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 26, color: "#fff", fontWeight: 700 }}>Ma Bouate</span>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: T.gold }} />
            </div>
          </div>

          {/* Hero Content */}
          <div style={{ margin: "40px 0" }}>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "rgba(205, 242, 43, 0.15)", border: `1px solid ${T.gold}44`,
              color: T.accent, padding: "6px 14px", borderRadius: 20, fontSize: 12.5, fontWeight: 600,
              marginBottom: 20
            }}>
              <Sparkles size={14} /> Solution tout-en-un pour votre Bouate
            </div>
            <h1 style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 40,
              fontWeight: 700,
              lineHeight: 1.25,
              color: "#fff",
              marginBottom: 20
            }}>
              Gérez votre entreprise en toute simplicité.
            </h1>
            <p style={{ fontSize: 16, color: "#B9BFCF", lineHeight: 1.7, maxWidth: 500, marginBottom: 36 }}>
              Ma Bouate accompagne les entreprises et indépendants avec une plateforme moderne, rapide, conforme et utilisable hors ligne.
            </p>

            {/* Feature checklist */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {[
                { icon: Zap, text: "Génération instantanée de devis & factures en FCFA" },
                { icon: Smartphone, text: "Application PWA installable & mode hors-ligne intégré" },
                { icon: ShieldCheck, text: "Gestion multi-rôles & sécurisation de vos encaissements" }
              ].map((feat, idx) => (
                <div key={idx} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 8,
                    background: "rgba(255, 255, 255, 0.06)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: T.accent, flexShrink: 0
                  }}>
                    <feat.icon size={16} />
                  </div>
                  <span style={{ fontSize: 14, color: "#E2E8F0", fontWeight: 500 }}>{feat.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom badge / footer */}
          <div style={{
            padding: "16px 20px",
            background: "rgba(255, 255, 255, 0.04)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderRadius: 12,
            display: "flex",
            alignItems: "center",
            gap: 12
          }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: T.teal, boxShadow: `0 0 8px ${T.teal}` }} />
            <span style={{ fontSize: 12.5, color: "#94A3B8" }}>
              Utilisé par des milliers de professionnels
            </span>
          </div>
        </div>

        {/* RIGHT PANEL: Auth Card Form */}
        <div style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 24px",
          boxSizing: "border-box"
        }}>
          <div style={{ width: 420, maxWidth: "100%" }}>

            {/* Mobile Header Logo */}
            <div className="login-mobile-logo" style={{ display: "none", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 28 }}>
              <div style={{
                width: 34, height: 34, borderRadius: 8,
                background: T.gold, display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 700, fontSize: 18, color: T.goldFg
              }}>
                M
              </div>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 24, color: "#fff", fontWeight: 700 }}>Ma Bouate</span>
            </div>

            <ConfigProvider theme={buildAntdTheme(false)}>
            <AntCard
              style={{ borderRadius: 16, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)", border: "1px solid rgba(255, 255, 255, 0.2)" }}
              styles={{ body: { padding: 30 } }}
            >
              {mode === "reset" || mode === "otp" || mode === "nouveau-mdp" ? (
                <div style={{ marginBottom: 22, textAlign: "center" }}>
                  <Typography.Title level={4} style={{ fontFamily: "'Space Grotesk', sans-serif", margin: "0 0 6px" }}>
                    {mode === "reset" ? "Réinitialiser le mot de passe" : mode === "otp" ? "Connexion par lien magique" : "Nouveau mot de passe"}
                  </Typography.Title>
                  <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                    {mode === "reset" ? "Saisissez votre e-mail pour recevoir le lien de réinitialisation."
                      : mode === "otp" ? "Recevez un lien de connexion par e-mail, sans mot de passe."
                      : "Choisissez votre nouveau mot de passe."}
                  </Typography.Text>
                </div>
              ) : (
                <Segmented
                  block
                  size="large"
                  value={mode}
                  onChange={(v) => { setMode(v); setError(""); setSuccessMsg(""); }}
                  options={[{ value: "connexion", label: "Connexion" }, { value: "inscription", label: "Créer un compte" }]}
                  style={{ marginBottom: 24 }}
                />
              )}

              <Form layout="vertical" onFinish={() => submit()} requiredMark={false}>
                {mode === "inscription" && (
                  <>
                    <Form.Item label="Nom de l'entreprise">
                      <Input size="large" prefix={<Building2 size={15} style={{ opacity: 0.5 }} />} placeholder="Ex. Akwaba Commerce"
                        value={entrepriseNom} onChange={(e) => setEntrepriseNom(e.target.value)} />
                    </Form.Item>
                    <Form.Item label="Votre nom complet">
                      <Input size="large" prefix={<User size={15} style={{ opacity: 0.5 }} />} placeholder="Ex. Kouassi Jean"
                        value={nomComplet} onChange={(e) => setNomComplet(e.target.value)} autoComplete="name" />
                    </Form.Item>
                  </>
                )}

                {mode !== "nouveau-mdp" && (
                  <Form.Item label="Adresse e-mail">
                    <Input size="large" type="email" required prefix={<Mail size={15} style={{ opacity: 0.5 }} />} placeholder="vous@entreprise.ci"
                      value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                  </Form.Item>
                )}

                {mode !== "reset" && mode !== "otp" && (
                  <Form.Item label={mode === "nouveau-mdp" ? "Nouveau mot de passe (8 caractères minimum)" : "Mot de passe"} style={{ marginBottom: mode === "connexion" ? 8 : undefined }}>
                    <Input.Password size="large" required prefix={<Lock size={15} style={{ opacity: 0.5 }} />} placeholder="••••••••"
                      value={password} onChange={(e) => setPassword(e.target.value)}
                      autoComplete={mode === "connexion" ? "current-password" : "new-password"}
                      iconRender={(visible) => (visible ? <EyeOff size={16} /> : <Eye size={16} />)} />
                  </Form.Item>
                )}

                {mode === "connexion" && (
                  <div style={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 4, marginBottom: 16 }}>
                    <Button type="link" size="small" onClick={() => { setMode("reset"); setError(""); setSuccessMsg(""); }}>Mot de passe oublié ?</Button>
                    <Button type="link" size="small" onClick={() => { setMode("otp"); setError(""); setSuccessMsg(""); }}>Se connecter par lien magique</Button>
                  </div>
                )}

                {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
                {successMsg && <Alert type="success" showIcon title={successMsg} style={{ marginBottom: 16 }} />}

                <Button type="primary" htmlType="submit" size="large" block loading={busy} iconPlacement="end" icon={!busy && <ArrowRight size={16} />}>
                  {mode === "connexion" ? "Se connecter" : mode === "inscription" ? "Créer mon compte" : mode === "nouveau-mdp" ? "Enregistrer le mot de passe" : "Envoyer le lien"}
                </Button>

                {(mode === "reset" || mode === "otp") && (
                  <div style={{ textAlign: "center", marginTop: 14 }}>
                    <Button type="text" onClick={() => { setMode("connexion"); setError(""); setSuccessMsg(""); }}>← Retour à la connexion</Button>
                  </div>
                )}
              </Form>
            </AntCard>
            </ConfigProvider>

            {mode === "inscription" && (
              <p style={{ textAlign: "center", color: "#94A3B8", fontSize: 12, marginTop: 18, lineHeight: 1.6 }}>
                En créant un compte, vous devenez Administrateur de votre espace. Vous pourrez inviter des collaborateurs ensuite.
              </p>
            )}

            {canInstall && (
              <div
                onClick={promptInstall}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  marginTop: 22,
                  color: T.accent,
                  fontSize: 13,
                  cursor: "pointer",
                  fontWeight: 500,
                  background: "rgba(205, 242, 43, 0.1)",
                  padding: "10px 16px",
                  borderRadius: 10,
                   border: `1px solid ${alpha(T.gold, 20)}`,
                  transition: "all 0.2s ease"
                }}
              >
                <Download size={15} /> Installer Ma Bouate sur cet appareil
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Embedded Responsive Styles */}
      <style>{`
        @media (max-width: 900px) {
          .login-hero-panel { display: none !important; }
          .login-mobile-logo { display: flex !important; }
        }
      `}</style>
    </div>
  );
}

