import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Pause, Play } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Brand } from '../../components/layout/AppLayout';
import { Button, Field, InlineError } from '../../components/common/UI';
import { loginSchema } from '../../validations';
import { errorMessage } from '../../services/api';
import hotel from '../../assets/images/hotel.jpg';
import video from '../../assets/videos/ambiance.mp4';
export default function LoginPage() {
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 761px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 761px)');
    const change = () => setDesktop(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  const { login } = useAuth();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string>();
  const [play, setPlay] = useState(!reduced);
  const [videoFailed, setVideoFailed] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string; password: string }>({ resolver: zodResolver(loginSchema) });
  return (
    <div className="login-page">
      <section className="login-scene">
        <img
          className="login-poster"
          src={hotel}
          alt="Hôtel de charme et piscine, entourés de palmiers"
        />
        {desktop && play && !reduced && !videoFailed && (
          <video
            className="login-video"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={hotel}
            onError={() => setVideoFailed(true)}
            aria-hidden="true"
          >
            <source src={video} type="video/mp4" />
          </video>
        )}
        <div className="login-shade" />
        <div className="login-scene-top">
          <Brand light />
          <span className="login-est">L’HOSPITALITÉ, RÉINVENTÉE.</span>
        </div>
        <div className="login-story">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <p className="eyebrow">BIENVENUE CHEZ Palais d’Ambre</p>
            <h1>
              L’art de recevoir.
              <br />
              <em>La sérénité de gérer.</em>
            </h1>
            <p>
              Chaque séjour mérite une attention particulière.
              <br />
              Chaque journée, une gestion en toute simplicité.
            </p>
            <div className="login-story-line">
              <span />
              <small>VOTRE EXCELLENCE COMMENCE ICI</small>
            </div>
          </motion.div>
        </div>
        <div className="login-scene-bottom">
          <span>Un lieu. Mille attentions.</span>
          {!reduced && !videoFailed && (
            <button
              onClick={() => setPlay((p) => !p)}
              aria-label={play ? 'Mettre la vidéo en pause' : 'Lire la vidéo'}
            >
              {play ? <Pause size={14} /> : <Play size={14} />}
              {play ? 'Pause' : 'Lecture'}
            </button>
          )}
        </div>
      </section>
      <section className="login-panel">
        <div className="login-mobile-brand">
          <Brand />
        </div>
        <div className="login-panel-top">
          <span className="tiny-dot" />
          VOTRE ESPACE PROFESSIONNEL
        </div>
        <motion.div
          className="login-form-wrap"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <div className="welcome-icon">
            <LockKeyhole size={22} strokeWidth={1.5} />
          </div>
          <p className="eyebrow">HEUREUX DE VOUS RETROUVER</p>
          <h2>
            Bienvenue
            <br />
            dans votre espace.
          </h2>
          <p className="login-description">
            Connectez-vous pour prendre soin
            <br className="desktop-only" /> de votre établissement.
          </p>
          <form
            onSubmit={handleSubmit(async (data) => {
              setError(undefined);
              try {
                const user = await login(data.email, data.password);
                navigate(user.role === 'DIRECTION' ? '/direction' : '/reception', {
                  replace: true,
                });
              } catch (e) {
                setError(errorMessage(e));
              }
            })}
            noValidate
          >
            <Field label="Adresse email" error={errors.email?.message}>
              <div className="input-icon">
                <Mail size={17} />
                <input
                  type="email"
                  autoComplete="username"
                  placeholder="vous@votre-hotel.com"
                  {...register('email')}
                  aria-invalid={!!errors.email}
                />
              </div>
            </Field>
            <Field label="Mot de passe" error={errors.password?.message}>
              <div className="input-icon">
                <LockKeyhole size={17} />
                <input
                  type={visible ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Votre mot de passe"
                  {...register('password')}
                  aria-invalid={!!errors.password}
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  onClick={() => setVisible((v) => !v)}
                >
                  {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </Field>
            <InlineError message={error} />
            <Button type="submit" busy={isSubmitting} className="login-submit">
              {isSubmitting ? 'Connexion en cours…' : 'Se connecter'}
              <ArrowRight size={18} />
            </Button>
          </form>
          <div className="login-security">
            <ShieldCheck size={15} />
            <span>Connexion sécurisée · Accès réservé à votre équipe</span>
          </div>
        </motion.div>
        <div className="login-panel-footer">
          <span>© 2026 Palais d’Ambre. Tous droits réservés.</span>
          <span>Gestion hôtelière</span>
        </div>
      </section>
    </div>
  );
}
