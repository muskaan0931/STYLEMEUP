import os
import torch
import torch.nn as nn
import torch.nn.functional as F
import numpy as np
from typing import Dict, Any, List, Optional, Tuple

class OutfitTransformer(nn.Module):
    """
    Multimodal Outfit Compatibility Transformer.
    Embeds visual features and categorical fashion metadata into a unified sequence of garment tokens.
    Self-attention computes pairwise affinities across garments, identifying mismatches and predicting
    the end-to-end outfit compatibility probability.
    """
    def __init__(self, visual_dim: int = 1280, d_model: int = 64, nhead: int = 4, num_layers: int = 2, max_items: int = 8):
        super().__init__()
        self.d_model = d_model
        self.max_items = max_items
        
        # Multimodal projection layers
        self.visual_proj = nn.Linear(visual_dim, d_model)
        self.category_embed = nn.Embedding(24, d_model)
        self.color_embed = nn.Embedding(32, d_model)
        self.formality_proj = nn.Linear(1, d_model)
        
        # Position and item-type embeddings
        self.pos_embed = nn.Parameter(torch.randn(1, max_items, d_model) * 0.02)
        
        # Transformer Encoder
        encoder_layer = nn.TransformerEncoderLayer(
            d_model=d_model,
            nhead=nhead,
            dim_feedforward=128,
            dropout=0.1,
            activation='relu',
            batch_first=True
        )
        self.transformer = nn.TransformerEncoder(encoder_layer, num_layers=num_layers)
        
        # Compatibility Prediction Head
        self.head = nn.Sequential(
            nn.Linear(d_model, 32),
            nn.ReLU(),
            nn.Linear(32, 1)
        )

    def forward(self, visual_feats: torch.Tensor, cat_ids: torch.Tensor, color_ids: torch.Tensor,
                formality_vals: torch.Tensor, mask: Optional[torch.Tensor] = None) -> Tuple[torch.Tensor, torch.Tensor]:
        """
        visual_feats: (B, N, visual_dim)
        cat_ids: (B, N)
        color_ids: (B, N)
        formality_vals: (B, N, 1)
        mask: (B, N) bool mask where True indicates padding to ignore
        Returns:
            prob: (B, 1) compatibility probability in [0, 1]
            attention_weights: (B, N, N) pairwise item attention matrix for mismatch identification
        """
        B, N, _ = visual_feats.shape
        v_emb = self.visual_proj(visual_feats)
        c_emb = self.category_embed(cat_ids)
        col_emb = self.color_embed(color_ids)
        f_emb = self.formality_proj(formality_vals)
        
        # Fusion token
        tokens = v_emb + c_emb + col_emb + f_emb + self.pos_embed[:, :N, :]
        
        # Apply transformer encoder
        encoded = self.transformer(tokens, src_key_padding_mask=mask)
        
        # Global outfit pooling (mean over valid items)
        if mask is not None:
            weights = (~mask).float().unsqueeze(-1)
            outfit_repr = (encoded * weights).sum(dim=1) / weights.sum(dim=1).clamp(min=1.0)
        else:
            outfit_repr = encoded.mean(dim=1)
            
        logits = self.head(outfit_repr)
        prob = torch.sigmoid(logits)
        
        # Pairwise inner product attention approximation for mismatch detection
        # High affinity = compatible; low affinity = mismatch
        q = F.normalize(encoded, p=2, dim=-1)
        pairwise_sim = torch.bmm(q, q.transpose(1, 2))
        
        return prob, pairwise_sim
