"""Modeli baze za sajt Pronađi se (napravljeno po šemi pronadji_se_baza.dbml).

Svaka klasa je jedna tabela. Posle svake izmene u ovom fajlu pokreni:
    alembic revision --autogenerate -m "kratak opis izmene"
    alembic upgrade head

`Mapped[int]` znači obavezno polje, a `Mapped[int | None]` polje koje može biti prazno.
"""

import enum
from datetime import date, datetime, time
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    Time,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

# ---------- LISTE VREDNOSTI ----------


class FigureType(str, enum.Enum):
    male = "male"
    female = "female"


class ExperienceLevel(str, enum.Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class TrainingPlace(str, enum.Enum):
    home = "home"
    gym = "gym"
    outdoor = "outdoor"


class GoalType(str, enum.Enum):
    weight_loss = "weight_loss"  # Mršavljenje
    recomposition = "recomposition"  # Smanjenje masti i jačanje mišića
    muscle_gain = "muscle_gain"  # Povećanje mišićne mase
    strength = "strength"  # Povećanje snage
    endurance = "endurance"  # Bolja kondicija i izdržljivost
    general_health = "general_health"  # Opšte zdravlje i pokretljivost
    race = "race"  # Priprema za trku
    comeback = "comeback"  # Povratak treningu nakon pauze


class ConsentType(str, enum.Enum):
    terms = "terms"
    privacy = "privacy"
    body_data = "body_data"
    newsletter = "newsletter"


class ReviewStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class TrainerAvailability(str, enum.Enum):
    open = "open"
    limited = "limited"
    full = "full"


class WorkMode(str, enum.Enum):
    in_person = "in_person"
    online = "online"


class RequestStatus(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    rejected = "rejected"
    withdrawn = "withdrawn"


class SharingScope(str, enum.Enum):
    weight_height = "weight_height"  # Telesna masa i visina
    body_composition = "body_composition"  # Procenat masti i mišića
    measurements = "measurements"  # Obimi i istorija merenja
    phone = "phone"  # Broj telefona


class AppointmentStatus(str, enum.Enum):
    pending = "pending"
    confirmed = "confirmed"
    done = "done"
    cancelled = "cancelled"


class MeasurementSource(str, enum.Enum):
    manual = "manual"
    scale = "scale"


class ExerciseMeasure(str, enum.Enum):
    reps = "reps"
    seconds = "seconds"
    distance = "distance"


class WorkoutType(str, enum.Enum):
    strength = "strength"
    cardio = "cardio"
    street_workout = "street_workout"
    running = "running"
    mobility = "mobility"
    other = "other"


class PlanStatus(str, enum.Enum):
    draft = "draft"
    active = "active"
    finished = "finished"


class WorkoutStatus(str, enum.Enum):
    proposed = "proposed"  # Trener predložio, a klijent još nije odobrio
    planned = "planned"
    in_progress = "in_progress"
    done = "done"
    partial = "partial"
    missed = "missed"


class WorkoutFeeling(str, enum.Enum):
    easy = "easy"
    right = "right"
    hard = "hard"


class GoalStatus(str, enum.Enum):
    active = "active"
    achieved = "achieved"
    abandoned = "abandoned"


class ConversationKind(str, enum.Enum):
    trainer = "trainer"
    support = "support"


class PostStatus(str, enum.Enum):
    draft = "draft"
    published = "published"


# ---------- 1. NALOZI ----------


class User(Base):
    """Svi nalozi: korisnici, treneri i administratori."""

    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("email = lower(email)", name="ck_users_email_lowercase"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    # Uvek malim slovima
    email: Mapped[str] = mapped_column(String(254), unique=True)
    # Prazno ako se prijavljuje samo preko Google naloga
    password_hash: Mapped[str | None] = mapped_column(String(255))
    first_name: Mapped[str] = mapped_column(String(80))
    last_name: Mapped[str] = mapped_column(String(80))
    email_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    is_active: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    # Pristup admin delu
    is_staff: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    # Pravo da piše blog, dodeljuje ga administrator
    can_write_posts: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    # Povećava se pri promeni lozinke i odjavi svuda, pa stare prijave prestaju da važe
    session_version: Mapped[int] = mapped_column(Integer, server_default=text("0"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    profile: Mapped["Profile | None"] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )
    trainer_profile: Mapped["TrainerProfile | None"] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )


class SocialAccount(Base):
    """Prijava preko Google naloga."""

    __tablename__ = "social_accounts"
    __table_args__ = (
        UniqueConstraint("provider", "provider_uid", name="uq_social_accounts_provider_provider_uid"),
        UniqueConstraint("user_id", "provider", name="uq_social_accounts_user_id_provider"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"))
    provider: Mapped[str] = mapped_column(String(20), server_default="google")
    # ID korisnika kod Google-a
    provider_uid: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Profile(Base):
    """Stranica Moj profil. Ima je i korisnik i trener."""

    __tablename__ = "profiles"

    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    username: Mapped[str | None] = mapped_column(String(40), unique=True)
    avatar_url: Mapped[str | None] = mapped_column(String(500))
    birth_date: Mapped[date | None] = mapped_column(Date)
    city_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("cities.id", ondelete="SET NULL")
    )
    phone: Mapped[str | None] = mapped_column(String(30))
    # Samo za vizuelni prikaz figure
    figure: Mapped[FigureType | None] = mapped_column(Enum(FigureType, name="figure_type"))
    height_cm: Mapped[Decimal | None] = mapped_column(Numeric(4, 1))
    goal: Mapped[GoalType | None] = mapped_column(Enum(GoalType, name="goal_type"))
    experience: Mapped[ExperienceLevel | None] = mapped_column(
        Enum(ExperienceLevel, name="experience_level")
    )
    days_per_week: Mapped[int | None] = mapped_column(SmallInteger)
    place: Mapped[TrainingPlace | None] = mapped_column(Enum(TrainingPlace, name="training_place"))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    user: Mapped["User"] = relationship(back_populates="profile")


class Consent(Base):
    """Bez važeće saglasnosti body_data ne upisuju se merenja ni povrede."""

    __tablename__ = "consents"
    __table_args__ = (
        Index("ix_consents_user_id_type", "user_id", "type"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"))
    type: Mapped[ConsentType] = mapped_column(Enum(ConsentType, name="consent_type"))
    # Koju verziju teksta je prihvatio/la
    document_version: Mapped[str] = mapped_column(String(20))
    granted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Prazno = saglasnost važi
    withdrawn_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class NotificationSettings(Base):
    __tablename__ = "notification_settings"

    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    new_message: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    request_status: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    measurement_reminder: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))


class City(Base):
    __tablename__ = "cities"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True)


# ---------- 2. TRENERI ----------


class TrainerProfile(Base):
    __tablename__ = "trainer_profiles"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    # Jedan korisnik = najviše jedan trenerski profil
    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    headline: Mapped[str | None] = mapped_column(String(160))
    bio: Mapped[str | None] = mapped_column(Text)
    city_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("cities.id", ondelete="SET NULL")
    )
    workplace: Mapped[str | None] = mapped_column(String(160))
    # Godina početka rada, iz nje se računa iskustvo
    training_since: Mapped[int | None] = mapped_column(SmallInteger)
    works_in_person: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    works_online: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    availability: Mapped[TrainerAvailability] = mapped_column(
        Enum(TrainerAvailability, name="trainer_availability"), server_default="open"
    )
    max_clients: Mapped[int | None] = mapped_column(SmallInteger)
    contact_email: Mapped[str | None] = mapped_column(String(254))
    instagram: Mapped[str | None] = mapped_column(String(100))
    youtube: Mapped[str | None] = mapped_column(String(200))
    is_published: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped["User"] = relationship(back_populates="trainer_profile")


class Specialty(Base):
    __tablename__ = "specialties"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    # Snaga, Početnici, Street workout...
    name: Mapped[str] = mapped_column(String(80), unique=True)


class TrainerSpecialty(Base):
    __tablename__ = "trainer_specialties"

    trainer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("trainer_profiles.id", ondelete="CASCADE"), primary_key=True
    )
    specialty_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("specialties.id", ondelete="CASCADE"), primary_key=True
    )


class TrainerCertificate(Base):
    """Oznaka Proverena diploma = bar jedan red sa statusom approved."""

    __tablename__ = "trainer_certificates"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    trainer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("trainer_profiles.id", ondelete="CASCADE")
    )
    title: Mapped[str] = mapped_column(String(160))
    issuer: Mapped[str | None] = mapped_column(String(160))
    year: Mapped[int | None] = mapped_column(SmallInteger)
    # Vidi samo administrator
    file_url: Mapped[str | None] = mapped_column(String(500))
    status: Mapped[ReviewStatus] = mapped_column(
        Enum(ReviewStatus, name="review_status"), server_default="pending"
    )
    reviewed_by: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class TrainerWorkingHours(Base):
    __tablename__ = "trainer_working_hours"
    __table_args__ = (
        CheckConstraint("weekday BETWEEN 1 AND 7", name="ck_trainer_working_hours_weekday"),
        CheckConstraint("ends_at > starts_at", name="ck_trainer_working_hours_order"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    trainer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("trainer_profiles.id", ondelete="CASCADE")
    )
    # 1 = ponedeljak, 7 = nedelja
    weekday: Mapped[int] = mapped_column(SmallInteger)
    starts_at: Mapped[time] = mapped_column(Time)
    ends_at: Mapped[time] = mapped_column(Time)


# ---------- 3. SARADNJA ----------


class CollaborationRequest(Base):
    __tablename__ = "collaboration_requests"
    __table_args__ = (
        Index("ix_collaboration_requests_trainer_id_status", "trainer_id", "status"),
        Index("ix_collaboration_requests_client_id", "client_id"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    client_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"))
    trainer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("trainer_profiles.id", ondelete="CASCADE")
    )
    message: Mapped[str] = mapped_column(String(500))
    goal: Mapped[GoalType] = mapped_column(Enum(GoalType, name="goal_type"))
    experience: Mapped[ExperienceLevel] = mapped_column(
        Enum(ExperienceLevel, name="experience_level")
    )
    days_per_week: Mapped[int] = mapped_column(SmallInteger)
    mode: Mapped[WorkMode] = mapped_column(Enum(WorkMode, name="work_mode"))
    available_times: Mapped[str | None] = mapped_column(String(200))
    # Osetljiv podatak, samo uz saglasnost
    injuries: Mapped[str | None] = mapped_column(Text)
    status: Mapped[RequestStatus] = mapped_column(
        Enum(RequestStatus, name="request_status"), server_default="pending"
    )
    # Poruka uz odbijanje
    trainer_reply: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class SharingPermission(Base):
    __tablename__ = "sharing_permissions"
    __table_args__ = (
        Index("ix_sharing_permissions_request_id_scope", "request_id", "scope"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    request_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("collaboration_requests.id", ondelete="CASCADE")
    )
    scope: Mapped[SharingScope] = mapped_column(Enum(SharingScope, name="sharing_scope"))
    granted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Prazno = trener vidi, ako saradnja traje
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Collaboration(Base):
    __tablename__ = "collaborations"
    __table_args__ = (
        # Korisnik može imati samo jednu aktivnu saradnju
        Index("one_active_trainer", "client_id", unique=True, postgresql_where=text("ended_at IS NULL")),
        Index("ix_collaborations_trainer_id_ended_at", "trainer_id", "ended_at"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    request_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("collaboration_requests.id", ondelete="CASCADE"), unique=True
    )
    client_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"))
    trainer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("trainer_profiles.id", ondelete="CASCADE")
    )
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Prazno = aktivna. Čim se upiše, trener gubi pristup
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    ended_by: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    # Klijent dozvolio da se računa u skinute kilograme
    count_weight_loss: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))


class TrainerNote(Base):
    """Beleške vidi samo trener."""

    __tablename__ = "trainer_notes"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    collaboration_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("collaborations.id", ondelete="CASCADE")
    )
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Appointment(Base):
    """Termini u kalendaru trenera."""

    __tablename__ = "appointments"
    __table_args__ = (
        Index("ix_appointments_collaboration_id_starts_at", "collaboration_id", "starts_at"),
        CheckConstraint("ends_at > starts_at", name="ck_appointments_order"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    collaboration_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("collaborations.id", ondelete="CASCADE")
    )
    workout_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("workouts.id", ondelete="SET NULL")
    )
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    location: Mapped[str | None] = mapped_column(String(160))
    focus: Mapped[str | None] = mapped_column(String(200))
    status: Mapped[AppointmentStatus] = mapped_column(
        Enum(AppointmentStatus, name="appointment_status"), server_default="pending"
    )

    workout: Mapped["Workout | None"] = relationship()


class TrainerReview(Base):
    __tablename__ = "trainer_reviews"
    __table_args__ = (
        CheckConstraint("rating BETWEEN 1 AND 5", name="ck_trainer_reviews_rating"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    # Utisak ostavlja samo stvarni klijent
    collaboration_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("collaborations.id", ondelete="CASCADE"), unique=True
    )
    # Od 1 do 5
    rating: Mapped[int] = mapped_column(SmallInteger)
    body: Mapped[str | None] = mapped_column(Text)
    status: Mapped[ReviewStatus] = mapped_column(
        Enum(ReviewStatus, name="review_status"), server_default="pending"
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


# ---------- 4. MERENJA ----------


class BodyMeasurement(Base):
    """BMI i svi procenti se računaju iz mase i visine."""

    __tablename__ = "body_measurements"
    __table_args__ = (
        Index("ix_body_measurements_user_id_measured_on", "user_id", "measured_on"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    # Čije je merenje
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"))
    measured_on: Mapped[date] = mapped_column(Date)
    source: Mapped[MeasurementSource] = mapped_column(
        Enum(MeasurementSource, name="measurement_source"), server_default="manual"
    )
    weight_kg: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    body_fat_kg: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    muscle_mass_kg: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    body_water_kg: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    protein_kg: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    bone_mineral_kg: Mapped[Decimal | None] = mapped_column(Numeric(4, 2))
    visceral_fat_level: Mapped[int | None] = mapped_column(SmallInteger)
    body_score: Mapped[int | None] = mapped_column(SmallInteger)
    shoulders_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    chest_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    waist_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    hips_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    left_arm_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    right_arm_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    left_thigh_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    right_thigh_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    calf_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    # Korisnik ili njegov trener
    entered_by: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_by: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), onupdate=func.now()
    )


# ---------- 5. TRENINZI ----------


class Exercise(Base):
    __tablename__ = "exercises"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(Text)
    muscle_group: Mapped[str | None] = mapped_column(String(80))
    measure: Mapped[ExerciseMeasure] = mapped_column(
        Enum(ExerciseMeasure, name="exercise_measure"), server_default="reps"
    )
    level: Mapped[ExperienceLevel | None] = mapped_column(
        Enum(ExperienceLevel, name="experience_level")
    )
    image_url: Mapped[str | None] = mapped_column(String(500))
    # Vežba sajta, vide je svi
    is_official: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    # Ko je dodao svoju vežbu
    created_by: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )


class WorkoutTemplate(Base):
    """Moji treninzi: Push, Pull, Legs...."""

    __tablename__ = "workout_templates"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    # Prazno = gotov šablon sajta
    owner_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE")
    )
    name: Mapped[str] = mapped_column(String(120))
    type: Mapped[WorkoutType] = mapped_column(Enum(WorkoutType, name="workout_type"))
    place: Mapped[TrainingPlace | None] = mapped_column(Enum(TrainingPlace, name="training_place"))
    duration_min: Mapped[int | None] = mapped_column(SmallInteger)
    note: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    exercises: Mapped[list["TemplateExercise"]] = relationship(
        order_by="TemplateExercise.position", cascade="all, delete-orphan", passive_deletes=True
    )


class HiddenTemplate(Base):
    """Gotov trening sajta koji je korisnik obrisao iz svoje liste. Ostali ga i dalje vide."""

    __tablename__ = "hidden_templates"

    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    template_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("workout_templates.id", ondelete="CASCADE"), primary_key=True
    )


class TemplateExercise(Base):
    __tablename__ = "template_exercises"
    __table_args__ = (
        Index("ix_template_exercises_template_id_position", "template_id", "position"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    template_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("workout_templates.id", ondelete="CASCADE")
    )
    exercise_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("exercises.id", ondelete="RESTRICT")
    )
    position: Mapped[int] = mapped_column(SmallInteger)
    rest_seconds: Mapped[int | None] = mapped_column(SmallInteger)
    note: Mapped[str | None] = mapped_column(String(300))

    exercise: Mapped["Exercise"] = relationship()
    sets: Mapped[list["TemplateSet"]] = relationship(
        order_by="TemplateSet.set_number", cascade="all, delete-orphan", passive_deletes=True
    )


class TemplateSet(Base):
    __tablename__ = "template_sets"
    __table_args__ = (
        UniqueConstraint("template_exercise_id", "set_number", name="uq_template_sets_template_exercise_id_set_number"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    template_exercise_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("template_exercises.id", ondelete="CASCADE")
    )
    set_number: Mapped[int] = mapped_column(SmallInteger)
    reps: Mapped[int | None] = mapped_column(SmallInteger)
    weight_kg: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    seconds: Mapped[int | None] = mapped_column(Integer)
    distance_m: Mapped[int | None] = mapped_column(Integer)


class SuggestedPlan(Base):
    """Gotovi predlozi za nove korisnike."""

    __tablename__ = "suggested_plans"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    goal: Mapped[GoalType] = mapped_column(Enum(GoalType, name="goal_type"))
    experience: Mapped[ExperienceLevel] = mapped_column(
        Enum(ExperienceLevel, name="experience_level")
    )
    days_per_week: Mapped[int] = mapped_column(SmallInteger)
    place: Mapped[TrainingPlace] = mapped_column(Enum(TrainingPlace, name="training_place"))
    # Tek kada ga trener pregleda
    is_published: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))


class SuggestedPlanDay(Base):
    __tablename__ = "suggested_plan_days"
    __table_args__ = (
        UniqueConstraint("suggested_plan_id", "weekday", name="uq_suggested_plan_days_suggested_plan_id_weekday"),
        CheckConstraint("weekday BETWEEN 1 AND 7", name="ck_suggested_plan_days_weekday"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    suggested_plan_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("suggested_plans.id", ondelete="CASCADE")
    )
    weekday: Mapped[int] = mapped_column(SmallInteger)
    template_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("workout_templates.id", ondelete="RESTRICT")
    )


class Plan(Base):
    __tablename__ = "plans"
    __table_args__ = (
        Index("ix_plans_user_id_status", "user_id", "status"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    # Čiji je plan
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"))
    created_by: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    suggested_plan_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("suggested_plans.id", ondelete="SET NULL")
    )
    name: Mapped[str] = mapped_column(String(120))
    goal: Mapped[GoalType | None] = mapped_column(Enum(GoalType, name="goal_type"))
    starts_on: Mapped[date] = mapped_column(Date)
    ends_on: Mapped[date | None] = mapped_column(Date)
    status: Mapped[PlanStatus] = mapped_column(
        Enum(PlanStatus, name="plan_status"), server_default="draft"
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    workouts: Mapped[list["Workout"]] = relationship(
        back_populates="plan", order_by="Workout.scheduled_on", passive_deletes=True
    )


class Workout(Base):
    """Trening na određeni dan. Vežbe se kopiraju iz šablona, pa izmena šablona ne menja istoriju."""

    __tablename__ = "workouts"
    __table_args__ = (
        Index("ix_workouts_user_id_scheduled_on", "user_id", "scheduled_on"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"))
    plan_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("plans.id", ondelete="SET NULL")
    )
    # Ko je dodao trening. Prazno = sam korisnik
    created_by: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    # Iz kog šablona je kopiran
    template_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("workout_templates.id", ondelete="SET NULL")
    )
    name: Mapped[str] = mapped_column(String(120))
    type: Mapped[WorkoutType] = mapped_column(Enum(WorkoutType, name="workout_type"))
    place: Mapped[TrainingPlace | None] = mapped_column(Enum(TrainingPlace, name="training_place"))
    scheduled_on: Mapped[date] = mapped_column(Date)
    scheduled_time: Mapped[time | None] = mapped_column(Time)
    duration_min: Mapped[int | None] = mapped_column(SmallInteger)
    status: Mapped[WorkoutStatus] = mapped_column(
        Enum(WorkoutStatus, name="workout_status"), server_default="planned"
    )
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    feeling: Mapped[WorkoutFeeling | None] = mapped_column(
        Enum(WorkoutFeeling, name="workout_feeling")
    )
    user_note: Mapped[str | None] = mapped_column(Text)

    plan: Mapped["Plan | None"] = relationship(back_populates="workouts")
    exercises: Mapped[list["WorkoutExercise"]] = relationship(
        order_by="WorkoutExercise.position", cascade="all, delete-orphan", passive_deletes=True
    )


class WorkoutExercise(Base):
    __tablename__ = "workout_exercises"
    __table_args__ = (
        Index("ix_workout_exercises_workout_id_position", "workout_id", "position"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    workout_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("workouts.id", ondelete="CASCADE")
    )
    exercise_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("exercises.id", ondelete="RESTRICT")
    )
    position: Mapped[int] = mapped_column(SmallInteger)
    rest_seconds: Mapped[int | None] = mapped_column(SmallInteger)
    note: Mapped[str | None] = mapped_column(String(300))

    exercise: Mapped["Exercise"] = relationship()
    sets: Mapped[list["WorkoutSet"]] = relationship(
        order_by="WorkoutSet.set_number", cascade="all, delete-orphan", passive_deletes=True
    )


class WorkoutSet(Base):
    """Planirano i urađeno jedno pored drugog."""

    __tablename__ = "workout_sets"
    __table_args__ = (
        UniqueConstraint("workout_exercise_id", "set_number", name="uq_workout_sets_workout_exercise_id_set_number"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    workout_exercise_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("workout_exercises.id", ondelete="CASCADE")
    )
    set_number: Mapped[int] = mapped_column(SmallInteger)
    planned_reps: Mapped[int | None] = mapped_column(SmallInteger)
    planned_weight_kg: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    planned_seconds: Mapped[int | None] = mapped_column(Integer)
    planned_distance_m: Mapped[int | None] = mapped_column(Integer)
    done_reps: Mapped[int | None] = mapped_column(SmallInteger)
    done_weight_kg: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    done_seconds: Mapped[int | None] = mapped_column(Integer)
    done_distance_m: Mapped[int | None] = mapped_column(Integer)
    # Prazno = serija još nije urađena
    done_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class PlanChange(Base):
    """Ko je i kada menjao zajednički plan."""

    __tablename__ = "plan_changes"
    __table_args__ = (
        Index("ix_plan_changes_plan_id_created_at", "plan_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    plan_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("plans.id", ondelete="CASCADE"))
    workout_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("workouts.id", ondelete="SET NULL")
    )
    changed_by: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    # Na primer: trening premešten
    action: Mapped[str] = mapped_column(String(40))
    # Stara i nova vrednost
    details: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Goal(Base):
    __tablename__ = "goals"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(160))
    # Ako je cilj vezan za vežbu
    exercise_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("exercises.id", ondelete="SET NULL")
    )
    # weight_kg, workouts_per_week, exercise_weight...
    metric: Mapped[str] = mapped_column(String(40))
    start_value: Mapped[Decimal | None] = mapped_column(Numeric(8, 2))
    target_value: Mapped[Decimal] = mapped_column(Numeric(8, 2))
    due_on: Mapped[date | None] = mapped_column(Date)
    status: Mapped[GoalStatus] = mapped_column(
        Enum(GoalStatus, name="goal_status"), server_default="active"
    )
    achieved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


# ---------- 6. PORUKE ----------


class Conversation(Base):
    __tablename__ = "conversations"
    __table_args__ = (
        UniqueConstraint("client_id", "trainer_id", name="uq_conversations_client_id_trainer_id"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    kind: Mapped[ConversationKind] = mapped_column(
        Enum(ConversationKind, name="conversation_kind"), server_default="trainer"
    )
    client_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"))
    # Prazno kada je razgovor sa timom sajta
    trainer_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("trainer_profiles.id", ondelete="CASCADE")
    )
    # Svaka strana može da zaustavi dalje poruke, i posle završetka saradnje
    blocked_by_client: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    blocked_by_trainer: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Message(Base):
    __tablename__ = "messages"
    __table_args__ = (
        Index("ix_messages_conversation_id_created_at", "conversation_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    conversation_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("conversations.id", ondelete="CASCADE")
    )
    # Prazno = tim Pronađi se
    sender_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE")
    )
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (
        Index("ix_notifications_user_id_read_at", "user_id", "read_at"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"))
    type: Mapped[str] = mapped_column(String(40))
    title: Mapped[str] = mapped_column(String(200))
    link: Mapped[str | None] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


# ---------- 7. SADRŽAJ ----------


class PostCategory(Base):
    __tablename__ = "post_categories"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    # Teretana, Kod kuće, Street workout, Trčanje
    name: Mapped[str] = mapped_column(String(80), unique=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True)


class Post(Base):
    __tablename__ = "posts"
    __table_args__ = (
        Index("ix_posts_status_published_at", "status", "published_at"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    category_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("post_categories.id", ondelete="RESTRICT")
    )
    author_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    title: Mapped[str] = mapped_column(String(200))
    slug: Mapped[str] = mapped_column(String(200), unique=True)
    excerpt: Mapped[str | None] = mapped_column(String(300))
    body: Mapped[str] = mapped_column(Text)
    cover_url: Mapped[str | None] = mapped_column(String(500))
    is_featured: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    status: Mapped[PostStatus] = mapped_column(
        Enum(PostStatus, name="post_status"), server_default="draft"
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    # Tehnika, Ishrana, Oporavak...
    name: Mapped[str] = mapped_column(String(60), unique=True)


class PostTag(Base):
    __tablename__ = "post_tags"

    post_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("posts.id", ondelete="CASCADE"), primary_key=True
    )
    tag_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True
    )


class SavedPost(Base):
    __tablename__ = "saved_posts"

    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    post_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("posts.id", ondelete="CASCADE"), primary_key=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Park(Base):
    __tablename__ = "parks"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    city_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("cities.id", ondelete="RESTRICT"))
    name: Mapped[str] = mapped_column(String(160))
    address: Mapped[str | None] = mapped_column(String(200))
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6))
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6))
    # Guma, trava, pesak
    surface: Mapped[str | None] = mapped_column(String(40))
    has_lighting: Mapped[bool | None] = mapped_column(Boolean)
    description: Mapped[str | None] = mapped_column(Text)
    status: Mapped[ReviewStatus] = mapped_column(
        Enum(ReviewStatus, name="review_status"), server_default="pending"
    )
    submitted_by: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    submitted_name: Mapped[str | None] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ParkImage(Base):
    __tablename__ = "park_images"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    park_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("parks.id", ondelete="CASCADE"))
    image_url: Mapped[str] = mapped_column(String(500))


class Equipment(Base):
    __tablename__ = "equipment"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    # Vratilo, Razboj, Ripstol...
    name: Mapped[str] = mapped_column(String(80), unique=True)


class ParkEquipment(Base):
    __tablename__ = "park_equipment"

    park_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("parks.id", ondelete="CASCADE"), primary_key=True
    )
    equipment_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("equipment.id", ondelete="CASCADE"), primary_key=True
    )


class ParkRating(Base):
    __tablename__ = "park_ratings"
    __table_args__ = (
        UniqueConstraint("park_id", "user_id", name="uq_park_ratings_park_id_user_id"),
        CheckConstraint("rating BETWEEN 1 AND 5", name="ck_park_ratings_rating"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    park_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("parks.id", ondelete="CASCADE"))
    user_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    # Od 1 do 5
    rating: Mapped[int] = mapped_column(SmallInteger)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Feedback(Base):
    """Forma Podeli svoje mišljenje."""

    __tablename__ = "feedback"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="SET NULL")
    )
    name: Mapped[str | None] = mapped_column(String(80))
    email: Mapped[str] = mapped_column(String(254))
    topic: Mapped[str] = mapped_column(String(60))
    message: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class NewsletterSubscriber(Base):
    __tablename__ = "newsletter_subscribers"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    unsubscribed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


# ---------- 8. BEZBEDNOST ----------


class RateLimit(Base):
    """Broj pokušaja prijave i slanja formi. Ključ je otisak, bez emaila i IP adrese."""

    __tablename__ = "rate_limits"

    key: Mapped[str] = mapped_column(String(120), primary_key=True)
    count: Mapped[int] = mapped_column(Integer)
    resets_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
