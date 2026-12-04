package handler

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"belezapura_go_api/internal/db"
)

type shopLookRequest struct {
	Title          string  `json:"title" binding:"required,max=120"`
	Description    string  `json:"description" binding:"max=500"`
	ImageURL       string  `json:"imageUrl" binding:"required,max=2500000"`
	ServiceID      string  `json:"serviceId" binding:"required,uuid"`
	ProfessionalID *string `json:"professionalId"`
	DisplayOrder   int     `json:"displayOrder"`
	Active         *bool   `json:"active"`
}

func requireShopLookEnabled(c *gin.Context, salonID string) (db.Salon, bool) {
	var salon db.Salon
	if err := db.DB.First(&salon, "id = ?", salonID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Salão não encontrado."})
		return salon, false
	}
	if !salon.ShopLookEnabled {
		c.JSON(http.StatusForbidden, gin.H{"error": "Módulo Shop the Look não habilitado para este salão."})
		return salon, false
	}
	return salon, true
}

func validateShopLookReferences(salonID, serviceID string, professionalID *string) (string, *string, string) {
	var svc db.Service
	if err := db.DB.Where("id = ? AND salon_id = ?", serviceID, salonID).First(&svc).Error; err != nil {
		return "", nil, "Serviço informado não pertence ao salão."
	}

	if professionalID != nil {
		trimmed := strings.TrimSpace(*professionalID)
		if trimmed == "" {
			return svc.ID, nil, ""
		}
		var pro db.Professional
		if err := db.DB.Where("id = ? AND salon_id = ?", trimmed, salonID).First(&pro).Error; err != nil {
			return "", nil, "Profissional informado não pertence ao salão."
		}
		return svc.ID, &pro.ID, ""
	}
	return svc.ID, nil, ""
}

func ListShopLookItems(c *gin.Context) {
	salonID := c.GetString("salonId")
	var salon db.Salon
	if err := db.DB.First(&salon, "id = ?", salonID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Salão não encontrado."})
		return
	}
	if !salon.ShopLookEnabled {
		c.JSON(http.StatusOK, gin.H{"enabled": false, "items": []db.ShopLookItem{}})
		return
	}

	var items []db.ShopLookItem
	if err := db.DB.Where("salon_id = ?", salonID).Order("display_order asc, created_at desc").Find(&items).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao carregar vitrine Shop the Look."})
		return
	}
	c.JSON(http.StatusOK, gin.H{"enabled": true, "items": items})
}

func CreateShopLookItem(c *gin.Context) {
	salonID := c.GetString("salonId")
	if _, ok := requireShopLookEnabled(c, salonID); !ok {
		return
	}

	var req shopLookRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Preencha título, foto e serviço válido."})
		return
	}

	svcID, proID, errMsg := validateShopLookReferences(salonID, req.ServiceID, req.ProfessionalID)
	if errMsg != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": errMsg})
		return
	}

	active := true
	if req.Active != nil {
		active = *req.Active
	}

	item := db.ShopLookItem{
		SalonID:        salonID,
		Title:          strings.TrimSpace(req.Title),
		Description:    strings.TrimSpace(req.Description),
		ImageURL:       strings.TrimSpace(req.ImageURL),
		ServiceID:      svcID,
		ProfessionalID: proID,
		DisplayOrder:   req.DisplayOrder,
		Active:         active,
	}
	if err := db.DB.Create(&item).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao salvar item do Shop the Look."})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func UpdateShopLookItem(c *gin.Context) {
	salonID := c.GetString("salonId")
	if _, ok := requireShopLookEnabled(c, salonID); !ok {
		return
	}

	itemID := c.Param("id")
	var item db.ShopLookItem
	if err := db.DB.Where("id = ? AND salon_id = ?", itemID, salonID).First(&item).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Item não encontrado."})
		return
	}

	var req shopLookRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Preencha título, foto e serviço válido."})
		return
	}

	svcID, proID, errMsg := validateShopLookReferences(salonID, req.ServiceID, req.ProfessionalID)
	if errMsg != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": errMsg})
		return
	}

	updates := map[string]interface{}{
		"title":           strings.TrimSpace(req.Title),
		"description":     strings.TrimSpace(req.Description),
		"image_url":       strings.TrimSpace(req.ImageURL),
		"service_id":      svcID,
		"professional_id": proID,
		"display_order":   req.DisplayOrder,
	}
	if req.Active != nil {
		updates["active"] = *req.Active
	}

	if err := db.DB.Model(&item).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar item."})
		return
	}
	_ = db.DB.First(&item, "id = ?", item.ID).Error
	c.JSON(http.StatusOK, item)
}

func DeleteShopLookItem(c *gin.Context) {
	salonID := c.GetString("salonId")
	if _, ok := requireShopLookEnabled(c, salonID); !ok {
		return
	}

	itemID := c.Param("id")
	res := db.DB.Where("id = ? AND salon_id = ?", itemID, salonID).Delete(&db.ShopLookItem{})
	if res.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao remover item."})
		return
	}
	if res.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Item não encontrado."})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true})
}
