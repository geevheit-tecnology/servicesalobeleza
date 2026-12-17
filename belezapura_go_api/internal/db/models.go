package db

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// ─── BeforeCreate hook to generate UUIDs ────────────────────────────────────

func newUUID() string {
	return uuid.New().String()
}

// ─── Models ──────────────────────────────────────────────────────────────────

type User struct {
	AuthProvider    string         `gorm:"not null;default:local" json:"-"`
	TokenVersion    int            `gorm:"not null;default:0" json:"-"`
	MFAEnabled      bool           `gorm:"column:mfa_enabled;not null;default:false" json:"mfaEnabled"`
	MFASecretEnc    string         `gorm:"column:mfa_secret_enc;not null;default:''" json:"-"`
	TermsAcceptedAt *time.Time     `gorm:"column:terms_accepted_at" json:"termsAcceptedAt,omitempty"`
	TermsVersion    string         `gorm:"column:terms_version;not null;default:''" json:"termsVersion,omitempty"`
	PrivacyVersion  string         `gorm:"column:privacy_version;not null;default:''" json:"privacyVersion,omitempty"`
	TermsAcceptedIP string         `gorm:"column:terms_accepted_ip;not null;default:''" json:"-"`
	ID              string         `gorm:"primaryKey;type:uuid" json:"id"`
	Email           string         `gorm:"uniqueIndex;not null" json:"email"`
	Password        string         `gorm:"not null" json:"-"`
	Name            string         `gorm:"not null" json:"name"`
	Role            string         `gorm:"default:owner" json:"role"` // owner | superadmin
	Status          string         `gorm:"default:active" json:"status"`
	SalonID         *string        `json:"salonId"`
	Salon           *Salon         `gorm:"foreignKey:SalonID" json:"salon,omitempty"`
	CreatedAt       time.Time      `json:"createdAt"`
	UpdatedAt       time.Time      `json:"updatedAt"`
	DeletedAt       gorm.DeletedAt `gorm:"index" json:"-"`
}

func (u *User) BeforeCreate(tx *gorm.DB) error {
	if u.ID == "" {
		u.ID = newUUID()
	}
	return nil
}

type Address struct {
	ZipCode  string `json:"zipCode"`
	Street   string `json:"street"`
	Number   string `json:"number"`
	District string `json:"district"`
	City     string `json:"city"`
	State    string `json:"state"`
}

type Salon struct {
	ReviewsRaw    string         `gorm:"type:text;not null;default:'[]'" json:"reviewsRaw"`
	Address       Address        `gorm:"embedded;embeddedPrefix:address_" json:"address"`
	Instagram     string         `json:"instagram"`
	PixName       string         `json:"pixName"`
	DepositPolicy string         `gorm:"not null;default:required" json:"depositPolicy"`
	DepositType   string         `gorm:"not null;default:percentage" json:"depositType"`
	DepositValue  float64        `gorm:"type:decimal(10,2);not null;default:20" json:"depositValue"`
	Timezone      string         `gorm:"not null;default:America/Sao_Paulo" json:"timezone"`
	BlockedDates  string         `gorm:"type:text;not null;default:'[]'" json:"blockedDates"`
	// WhatsApp sob demanda: só dispara quando o Super Admin ativa para o salão.
	WhatsAppEnabled      bool `gorm:"column:whatsapp_enabled;not null;default:false" json:"whatsappEnabled"`
	WhatsAppMonthlyLimit int  `gorm:"column:whatsapp_monthly_limit;not null;default:0" json:"whatsappMonthlyLimit"` // 0 = usa o padrão do plano
	ExtraProfessionals   int  `gorm:"column:extra_professionals;not null;default:0" json:"extraProfessionals"`       // usuários extras avulsos contratados
	// Módulos verticais sob demanda / plano superior (desligados por padrão; liberados apenas pelo Super Admin)
	ShopLookEnabled    bool     `gorm:"column:shop_look_enabled;not null;default:false" json:"shopLookEnabled"`
	ReturnRadarEnabled bool     `gorm:"column:return_radar_enabled;not null;default:false" json:"returnRadarEnabled"`
	FlashFillEnabled   bool     `gorm:"column:flash_fill_enabled;not null;default:false" json:"flashFillEnabled"`
	InstagramAIEnabled bool     `gorm:"column:instagram_ai_enabled;not null;default:false" json:"instagramAiEnabled"`
	MarketplaceListed  bool     `gorm:"column:marketplace_listed;not null;default:false" json:"marketplaceListed"`
	Latitude           *float64 `gorm:"column:latitude" json:"latitude,omitempty"`
	Longitude          *float64 `gorm:"column:longitude" json:"longitude,omitempty"`
	ID            string         `gorm:"primaryKey;type:uuid" json:"id"`
	Slug          string         `gorm:"uniqueIndex;not null" json:"slug"`
	Name          string         `gorm:"not null" json:"name"`
	Document      *string        `gorm:"index" json:"document"`
	Phone         *string        `json:"phone"`
	PixKey        *string        `json:"pixKey"`
	Logo          *string        `gorm:"type:text" json:"logo"`
	Cover         *string        `gorm:"type:text" json:"cover"`
	Gallery       string         `gorm:"type:text" json:"gallery"`
	MainColor     *string        `json:"mainColor"`
	ScheduleRaw   string         `gorm:"type:text" json:"scheduleRaw"`
	Users         []User         `gorm:"foreignKey:SalonID" json:"users,omitempty"`
	Clients       []Client       `gorm:"foreignKey:SalonID" json:"clients,omitempty"`
	Professionals []Professional `gorm:"foreignKey:SalonID" json:"professionals,omitempty"`
	Services      []Service      `gorm:"foreignKey:SalonID" json:"services,omitempty"`
	Appointments  []Appointment  `gorm:"foreignKey:SalonID" json:"appointments,omitempty"`
	Subscriptions []Subscription `gorm:"foreignKey:SalonID" json:"subscriptions,omitempty"`
	CreatedAt     time.Time      `json:"createdAt"`
	UpdatedAt     time.Time      `json:"updatedAt"`
	DeletedAt     gorm.DeletedAt `gorm:"index" json:"-"`
}

func (s *Salon) BeforeCreate(tx *gorm.DB) error {
	if s.ID == "" {
		s.ID = newUUID()
	}
	return nil
}

type Client struct {
	ID           string         `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID      string         `gorm:"not null" json:"salonId"`
	Salon        Salon          `gorm:"foreignKey:SalonID" json:"-"`
	Name         string         `gorm:"not null" json:"name"`
	Phone        *string        `json:"phone"`
	Status       string         `gorm:"default:active" json:"status"`
	LastVisit    *time.Time     `json:"lastVisit"`
	Visits       int            `gorm:"default:0" json:"visits"`
	TotalSpent   float64        `gorm:"default:0.0;type:decimal(10,2)" json:"totalSpent"`
	Tags         string         `gorm:"type:text" json:"tags"` // comma-separated
	Appointments []Appointment  `gorm:"foreignKey:ClientID" json:"appointments,omitempty"`
	CreatedAt    time.Time      `json:"createdAt"`
	UpdatedAt    time.Time      `json:"updatedAt"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}

func (c *Client) BeforeCreate(tx *gorm.DB) error {
	if c.ID == "" {
		c.ID = newUUID()
	}
	return nil
}

type Professional struct {
	Phone        *string        `json:"phone,omitempty"`
	ID           string         `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID      string         `gorm:"not null" json:"salonId"`
	Salon        Salon          `gorm:"foreignKey:SalonID" json:"-"`
	Name         string         `gorm:"not null" json:"name"`
	Specialty    *string        `json:"specialty"`
	Avatar       *string        `gorm:"type:text" json:"avatar"`
	Commission   float64        `gorm:"default:0.0;type:decimal(5,2)" json:"commission"`
	Status       string         `gorm:"default:active" json:"status"`
	Appointments []Appointment  `gorm:"foreignKey:ProfessionalID" json:"appointments,omitempty"`
	CreatedAt    time.Time      `json:"createdAt"`
	UpdatedAt    time.Time      `json:"updatedAt"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}

func (p *Professional) BeforeCreate(tx *gorm.DB) error {
	if p.ID == "" {
		p.ID = newUUID()
	}
	return nil
}

type Service struct {
	Category     string         `json:"cat"`
	ID           string         `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID      string         `gorm:"not null" json:"salonId"`
	Salon        Salon          `gorm:"foreignKey:SalonID" json:"-"`
	Name         string         `gorm:"not null" json:"name"`
	Price        float64        `gorm:"type:decimal(10,2)" json:"price"`
	Duration     int            `json:"duration"` // minutes
	Status       string         `gorm:"default:active" json:"status"`
	Appointments []Appointment  `gorm:"foreignKey:ServiceID" json:"appointments,omitempty"`
	CreatedAt    time.Time      `json:"createdAt"`
	UpdatedAt    time.Time      `json:"updatedAt"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}

func (s *Service) BeforeCreate(tx *gorm.DB) error {
	if s.ID == "" {
		s.ID = newUUID()
	}
	return nil
}

type Appointment struct {
	Deposit        float64        `gorm:"type:decimal(10,2);not null;default:0" json:"deposit"`
	EndsAt         time.Time      `json:"endsAt"`
	ID             string         `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID        string         `gorm:"not null" json:"salonId"`
	Salon          Salon          `gorm:"foreignKey:SalonID" json:"-"`
	ClientID       string         `gorm:"not null" json:"clientId"`
	Client         Client         `gorm:"foreignKey:ClientID" json:"client,omitempty"`
	ProfessionalID string         `gorm:"not null" json:"professionalId"`
	Professional   Professional   `gorm:"foreignKey:ProfessionalID" json:"professional,omitempty"`
	ServiceID      string         `gorm:"not null" json:"serviceId"`
	Service        Service        `gorm:"foreignKey:ServiceID" json:"service,omitempty"`
	Date           time.Time      `json:"date"`
	Value          float64        `gorm:"type:decimal(10,2)" json:"value"`
	PaymentMethod  *string        `json:"paymentMethod"`
	Status         string         `gorm:"default:waiting" json:"status"` // waiting|confirmed|cancelled|done
	CreatedAt      time.Time      `json:"createdAt"`
	UpdatedAt      time.Time      `json:"updatedAt"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}

func (a *Appointment) BeforeCreate(tx *gorm.DB) error {
	if a.ID == "" {
		a.ID = newUUID()
	}
	return nil
}

type Plan struct {
	ID               string         `gorm:"primaryKey;type:uuid" json:"id"`
	Name             string         `gorm:"not null" json:"name"`
	Price            float64        `gorm:"type:decimal(10,2)" json:"price"`
	Period           string         `gorm:"default:/mês" json:"period"`
	Highlight        bool           `gorm:"default:false" json:"highlight"`
	Features         string         `gorm:"type:text" json:"featuresRaw"` // JSON array stored as text
	MaxProfessionals int            `gorm:"default:0" json:"maxProfessionals"`
	MaxSubscriptions int            `gorm:"default:0" json:"maxSubscriptions"`
	Color            string         `gorm:"default:#000000" json:"color"`
	Subscriptions    []Subscription `gorm:"foreignKey:PlanID" json:"subscriptions,omitempty"`
	CreatedAt        time.Time      `json:"createdAt"`
	UpdatedAt        time.Time      `json:"updatedAt"`
	DeletedAt        gorm.DeletedAt `gorm:"index" json:"-"`
}

func (p *Plan) BeforeCreate(tx *gorm.DB) error {
	if p.ID == "" {
		p.ID = newUUID()
	}
	return nil
}

type Subscription struct {
	CurrentPeriodEnd       *time.Time     `json:"currentPeriodEnd"`
	PendingPlanID          *string        `json:"pendingPlanId"`
	PaymentReference       string         `json:"paymentReference"`
	RequestedPrice         *float64       `json:"requestedPrice"`
	CancelAtPeriodEnd      bool           `gorm:"column:cancel_at_period_end;not null;default:false" json:"cancelAtPeriodEnd"`
	CanceledAt             *time.Time     `gorm:"column:canceled_at" json:"canceledAt,omitempty"`
	CancellationReason     string         `gorm:"column:cancellation_reason;not null;default:''" json:"cancellationReason,omitempty"`
	RenewalNotifiedAt      *time.Time     `gorm:"column:renewal_notified_at" json:"renewalNotifiedAt,omitempty"`
	PaymentFailedAt        *time.Time     `gorm:"column:payment_failed_at" json:"paymentFailedAt,omitempty"`
	ExternalSubscriptionID string         `gorm:"column:external_subscription_id;not null;default:''" json:"externalSubscriptionId,omitempty"`
	ID                     string         `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID                string         `gorm:"not null" json:"salonId"`
	Salon                  Salon          `gorm:"foreignKey:SalonID" json:"salon,omitempty"`
	PlanID                 string         `gorm:"not null" json:"planId"`
	Plan                   *Plan          `gorm:"foreignKey:PlanID" json:"plan,omitempty"`
	Status                 string         `gorm:"default:TRIAL" json:"status"` // ACTIVE | CANCELED | TRIAL | EXPIRED | LATE | BLOCKED
	Price                  float64        `gorm:"type:decimal(10,2)" json:"price"`
	TrialEnds              *time.Time     `json:"trialEnds"`
	CreatedAt              time.Time      `json:"createdAt"`
	UpdatedAt              time.Time      `json:"updatedAt"`
	DeletedAt              gorm.DeletedAt `gorm:"index" json:"-"`
}

func (s *Subscription) BeforeCreate(tx *gorm.DB) error {
	if s.ID == "" {
		s.ID = newUUID()
	}
	return nil
}

type SystemSettings struct {
	ID                   string     `gorm:"primaryKey;type:uuid" json:"id"`
	PlatformName         string     `gorm:"default:LotusControl" json:"platformName"`
	Domain               string     `gorm:"default:lotuscontrol.com.br" json:"domain"`
	SupportEmail         string     `gorm:"default:geevheittecnology@gmail.com" json:"supportEmail"`
	TrialDays            int        `gorm:"default:14" json:"trialDays"`
	DefaultPlanID        *string    `json:"defaultPlanId"`
	PixKey               string     `gorm:"column:pix_key;default:''" json:"pixKey"`
	PixName              string     `gorm:"column:pix_name;default:''" json:"pixName"`
	ExtraUserPrice       float64    `gorm:"column:extra_user_price;type:decimal(10,2);not null;default:29.90" json:"extraUserPrice"`
	AdminWhatsApp        string     `gorm:"column:admin_whatsapp;not null;default:''" json:"adminWhatsapp"`
	MaintenanceMode      bool       `gorm:"column:maintenance_mode;not null;default:false" json:"maintenanceMode"`
	MaintenanceMessage   string     `gorm:"column:maintenance_message;not null;default:'Estamos realizando uma manutenção programada para melhorar sua experiência. Voltamos em breve!'" json:"maintenanceMessage"`
	MaintenanceUpdatedAt *time.Time `gorm:"column:maintenance_updated_at" json:"maintenanceUpdatedAt"`
	UpdatedAt            time.Time  `json:"updatedAt"`
}

func (s *SystemSettings) BeforeCreate(tx *gorm.DB) error {
	if s.ID == "" {
		s.ID = newUUID()
	}
	return nil
}

type AdminAuditLog struct {
	ID        string    `gorm:"primaryKey;type:uuid" json:"id"`
	Action    string    `gorm:"not null;index" json:"action"`
	UserID    *string   `json:"userId"`
	UserName  *string   `json:"userName"`
	Resource  string    `gorm:"not null" json:"resource"`
	Detail    string    `gorm:"not null" json:"detail"`
	Level     string    `gorm:"default:info;index" json:"level"`
	CreatedAt time.Time `gorm:"index" json:"createdAt"`
}

func (a *AdminAuditLog) BeforeCreate(tx *gorm.DB) error {
	if a.ID == "" {
		a.ID = newUUID()
	}
	return nil
}

// Payment records confirmed subscription receipts. Reference is unique across salons.
type Payment struct {
	ID             string     `gorm:"primaryKey;type:uuid" json:"id"`
	SubscriptionID string     `gorm:"not null" json:"subscriptionId"`
	Reference      string     `gorm:"uniqueIndex;not null" json:"reference"`
	Amount         float64    `gorm:"type:decimal(10,2);not null" json:"amount"`
	ApprovedBy     string     `gorm:"not null" json:"approvedBy"`
	Status         string     `gorm:"not null;default:paid" json:"status"`
	Provider       string     `gorm:"not null;default:manual_pix" json:"provider"`
	RefundedAt     *time.Time `json:"refundedAt,omitempty"`
	CreatedAt      time.Time  `json:"createdAt"`
}

func (p *Payment) BeforeCreate(tx *gorm.DB) error {
	if p.ID == "" {
		p.ID = newUUID()
	}
	return nil
}

type PasswordResetToken struct {
	ID        string     `gorm:"primaryKey;type:uuid" json:"id"`
	UserID    string     `gorm:"not null;index" json:"userId"`
	TokenHash string     `gorm:"uniqueIndex;not null" json:"-"`
	ExpiresAt time.Time  `gorm:"not null;index" json:"expiresAt"`
	UsedAt    *time.Time `json:"usedAt,omitempty"`
	RequestIP string     `gorm:"not null;default:''" json:"-"`
	CreatedAt time.Time  `json:"createdAt"`
}

func (p *PasswordResetToken) BeforeCreate(tx *gorm.DB) error {
	if p.ID == "" {
		p.ID = newUUID()
	}
	return nil
}

type ConsentRecord struct {
	ID          string    `gorm:"primaryKey;type:uuid" json:"id"`
	UserID      *string   `gorm:"index" json:"userId,omitempty"`
	SalonID     *string   `gorm:"index" json:"salonId,omitempty"`
	ConsentType string    `gorm:"not null" json:"consentType"`
	Version     string    `gorm:"not null" json:"version"`
	Granted     bool      `gorm:"not null;default:true" json:"granted"`
	Metadata    string    `gorm:"type:text;not null;default:'{}'" json:"metadata"`
	IPAddress   string    `gorm:"not null;default:''" json:"-"`
	UserAgent   string    `gorm:"not null;default:''" json:"-"`
	CreatedAt   time.Time `json:"createdAt"`
}

func (c *ConsentRecord) BeforeCreate(tx *gorm.DB) error {
	if c.ID == "" {
		c.ID = newUUID()
	}
	return nil
}

type RefundRequest struct {
	ID             string     `gorm:"primaryKey;type:uuid" json:"id"`
	Protocol       string     `gorm:"uniqueIndex;not null" json:"protocol"`
	SalonID        string     `gorm:"not null;index" json:"salonId"`
	SubscriptionID string     `gorm:"not null" json:"subscriptionId"`
	PaymentID      string     `gorm:"not null" json:"paymentId"`
	UserID         string     `gorm:"not null" json:"userId"`
	Amount         float64    `gorm:"type:decimal(10,2);not null" json:"amount"`
	Reason         string     `gorm:"not null;default:''" json:"reason"`
	Status         string     `gorm:"not null;default:pending" json:"status"`
	CreatedAt      time.Time  `json:"createdAt"`
	ResolvedAt     *time.Time `json:"resolvedAt,omitempty"`
}

func (r *RefundRequest) BeforeCreate(tx *gorm.DB) error {
	if r.ID == "" {
		r.ID = newUUID()
	}
	return nil
}

type BillingWebhookEvent struct {
	ID          string    `gorm:"primaryKey;type:uuid" json:"id"`
	EventID     string    `gorm:"uniqueIndex;not null" json:"eventId"`
	Provider    string    `gorm:"not null" json:"provider"`
	EventType   string    `gorm:"not null" json:"eventType"`
	ProcessedAt time.Time `json:"processedAt"`
}

func (e *BillingWebhookEvent) BeforeCreate(tx *gorm.DB) error {
	if e.ID == "" {
		e.ID = newUUID()
	}
	return nil
}

type Product struct {
	ID          string    `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID     string    `gorm:"not null;index" json:"-"`
	Name        string    `gorm:"not null" json:"nome"`
	Category    string    `json:"categoria"`
	Quantity    int       `gorm:"not null" json:"qtde"`
	Minimum     int       `gorm:"not null" json:"min"`
	Price       float64   `gorm:"type:decimal(10,2);not null" json:"price"`
	InternalUse bool      `json:"usoInterno"`
	ForSale     bool      `json:"venda"`
	Version     int       `gorm:"not null;default:1" json:"version"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

func (p *Product) BeforeCreate(tx *gorm.DB) error {
	if p.ID == "" {
		p.ID = newUUID()
	}
	return nil
}

type ShopLookItem struct {
	ID             string    `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID        string    `gorm:"not null;index" json:"salonId"`
	Title          string    `gorm:"not null" json:"title"`
	Description    string    `gorm:"type:text;not null;default:''" json:"description"`
	ImageURL       string    `gorm:"type:text;not null" json:"imageUrl"`
	ServiceID      string    `gorm:"not null;index" json:"serviceId"`
	ProfessionalID *string   `gorm:"index" json:"professionalId,omitempty"`
	DisplayOrder   int       `gorm:"not null;default:0" json:"displayOrder"`
	Active         bool      `gorm:"not null;default:true" json:"active"`
	CreatedAt      time.Time `json:"createdAt"`
	UpdatedAt      time.Time `json:"updatedAt"`
}

func (s *ShopLookItem) BeforeCreate(tx *gorm.DB) error {
	if s.ID == "" {
		s.ID = newUUID()
	}
	return nil
}

type ReturnRadarConfig struct {
	ID              string    `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID         string    `gorm:"uniqueIndex;not null" json:"salonId"`
	DefaultDays     int       `gorm:"not null;default:30" json:"defaultDays"`
	MessageTemplate string    `gorm:"type:text;not null;default:''" json:"messageTemplate"`
	AutoSend        bool      `gorm:"not null;default:false" json:"autoSend"`
	UpdatedAt       time.Time `json:"updatedAt"`
}

func (r *ReturnRadarConfig) BeforeCreate(tx *gorm.DB) error {
	if r.ID == "" {
		r.ID = newUUID()
	}
	return nil
}

type ReturnRadarDispatch struct {
	ID        string    `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID   string    `gorm:"not null;index" json:"salonId"`
	ClientID  string    `gorm:"not null;index" json:"clientId"`
	ServiceID *string   `gorm:"index" json:"serviceId,omitempty"`
	Channel   string    `gorm:"not null;default:whatsapp" json:"channel"`
	Status    string    `gorm:"not null;default:sent" json:"status"`
	Message   string    `gorm:"type:text;not null;default:''" json:"message"`
	SentAt    time.Time `gorm:"index" json:"sentAt"`
}

func (d *ReturnRadarDispatch) BeforeCreate(tx *gorm.DB) error {
	if d.ID == "" {
		d.ID = newUUID()
	}
	return nil
}

type WaitlistEntry struct {
	ID              string    `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID         string    `gorm:"not null;index" json:"salonId"`
	ServiceID       *string   `gorm:"index" json:"serviceId,omitempty"`
	ProfessionalID  *string   `gorm:"index" json:"professionalId,omitempty"`
	ClientName      string    `gorm:"not null" json:"clientName"`
	ClientPhone     string    `gorm:"not null" json:"clientPhone"`
	PreferredDate   string    `gorm:"not null;default:''" json:"preferredDate"`
	PreferredPeriod string    `gorm:"not null;default:qualquer" json:"preferredPeriod"`
	Status          string    `gorm:"not null;default:waiting" json:"status"`
	CreatedAt       time.Time `json:"createdAt"`
}

func (w *WaitlistEntry) BeforeCreate(tx *gorm.DB) error {
	if w.ID == "" {
		w.ID = newUUID()
	}
	return nil
}

type FlashFillOffer struct {
	ID                   string     `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID              string     `gorm:"not null;index" json:"salonId"`
	AppointmentID        *string    `gorm:"index" json:"appointmentId,omitempty"`
	ServiceID            string     `gorm:"not null" json:"serviceId"`
	ProfessionalID       string     `gorm:"not null" json:"professionalId"`
	SlotDate             time.Time  `gorm:"not null" json:"slotDate"`
	EndsAt               time.Time  `gorm:"not null" json:"endsAt"`
	DiscountPercent      int        `gorm:"not null;default:0" json:"discountPercent"`
	Token                string     `gorm:"uniqueIndex;not null" json:"token"`
	Status               string     `gorm:"not null;default:open" json:"status"`
	HeldByPhone          string     `gorm:"not null;default:''" json:"heldByPhone,omitempty"`
	HeldUntil            *time.Time `json:"heldUntil,omitempty"`
	ClaimedAppointmentID *string    `json:"claimedAppointmentId,omitempty"`
	ExpiresAt            time.Time  `gorm:"not null" json:"expiresAt"`
	CreatedAt            time.Time  `json:"createdAt"`
}

func (f *FlashFillOffer) BeforeCreate(tx *gorm.DB) error {
	if f.ID == "" {
		f.ID = newUUID()
	}
	return nil
}

type LoginAttempt struct {
	AttemptKey  string     `gorm:"primaryKey;column:attempt_key" json:"attemptKey"`
	Attempts    int        `gorm:"not null;default:0" json:"attempts"`
	LockedUntil *time.Time `gorm:"column:locked_until" json:"lockedUntil,omitempty"`
	LastAttempt time.Time  `gorm:"not null;index;column:last_attempt" json:"lastAttempt"`
}

type AddonRequest struct {
	ID          string     `gorm:"primaryKey;type:uuid" json:"id"`
	SalonID     *string    `gorm:"type:uuid;index" json:"salonId,omitempty"`
	AddonType   string     `gorm:"column:addon_type;not null" json:"addonType"` // extra_user | whatsapp_ai
	Quantity    int        `gorm:"not null;default:1" json:"quantity"`
	UnitPrice   float64    `gorm:"column:unit_price;type:decimal(10,2);not null;default:0" json:"unitPrice"`
	TotalPrice  float64    `gorm:"column:total_price;type:decimal(10,2);not null;default:0" json:"totalPrice"`
	ClientName  string     `gorm:"column:client_name;not null" json:"clientName"`
	CompanyName string     `gorm:"column:company_name;not null" json:"companyName"`
	Contact     string     `gorm:"not null" json:"contact"`
	CurrentPlan string     `gorm:"column:current_plan;not null;default:''" json:"currentPlan"`
	Notes       string     `gorm:"type:text;not null;default:''" json:"notes"`
	Status      string     `gorm:"not null;default:pending;index" json:"status"` // pending | in_progress | completed
	AppliedAt   *time.Time `gorm:"column:applied_at" json:"appliedAt,omitempty"`
	CreatedAt   time.Time  `json:"createdAt"`
	UpdatedAt   time.Time  `json:"updatedAt"`
}

func (a *AddonRequest) BeforeCreate(tx *gorm.DB) error {
	if a.ID == "" {
		a.ID = newUUID()
	}
	return nil
}
