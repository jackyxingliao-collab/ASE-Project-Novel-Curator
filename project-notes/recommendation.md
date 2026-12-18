# Personalized Recommendation Algorithm & Preference Weighting Plan

This is the Prototype 1 design plan. The [P2 hybrid guide](../Hien/P2-HYBRID-RUN.md) describes the current app and storage.

## 1. Problem Statement & Motivation
Currently, the prototype presents novels strictly in the fixed array order of `app/data/novels.json`. 
- **No Personalization**: A user shortlisting Xianxia/Fantasy novels continues to be served arbitrary, unrelated novels (e.g. Modern Romance or Slice-of-Life).
- **No Weights**: Interactions (Shortlist, Skip) do not influence future candidate prioritization.
- **Cold vs. Warm Experience**: The prototype does not adapt or reflect user tastes.

---

## 2. Recommendation Algorithm Architecture

```mermaid
flowchart TD
    Catalog["Catalog (30 Novels: Genres, Tags, Authors)"] --> FilterCandidates["Filter Unreviewed Novels (Exclude Shortlist & Skipped)"]
    
    subgraph UserProfile["User Preference Vector"]
        GW["Genre Weights w(g)"]
        TW["Tag Weights w(t)"]
        AW["Author Weights w(a)"]
        SW["Status Weights w(s)"]
    end
    
    FilterCandidates --> Scorer["Relevance Scoring Engine"]
    UserProfile --> Scorer
    
    Scorer --> Sorter["Dynamic Re-ranking (Sort by Score descending)"]
    Sorter --> CandidateCard["Candidate Novel Presentation"]
    
    CandidateCard -->|Shortlist| PositiveSignal["Positive Weights Update (+3 Genre, +1.2 Tag, +2.5 Author)"]
    CandidateCard -->|Skip| NegativeSignal["Negative Weights Update (-0.8 Genre, -0.3 Tag, -0.6 Author)"]
    
    PositiveSignal --> UserProfile
    NegativeSignal --> UserProfile
    UserProfile --> Storage["Persist in app/data/users.json & localStorage"]
```

---

## 3. Mathematical Model & Scoring Function

### 3.1 Preference Vector
For user $u$, preferences are represented as four weight dictionaries:
- $W_u^{\text{genre}}(g)$ for each genre $g$
- $W_u^{\text{tag}}(t)$ for each tag $t$
- $W_u^{\text{author}}(a)$ for novel author $a$
- $W_u^{\text{status}}(s)$ for publication status $s$

### 3.2 Weight Update Rules
1. **SHORTLIST** (Strong positive intent):
   $$\forall g \in N.\text{genres}: W_u^{\text{genre}}(g) \leftarrow W_u^{\text{genre}}(g) + 3.0$$
   $$\forall t \in N.\text{tags}: W_u^{\text{tag}}(t) \leftarrow W_u^{\text{tag}}(t) + 1.2$$
   $$W_u^{\text{author}}(N.\text{author}) \leftarrow W_u^{\text{author}}(N.\text{author}) + 2.5$$
   $$W_u^{\text{status}}(N.\text{status}) \leftarrow W_u^{\text{status}}(N.\text{status}) + 1.0$$

2. **SKIP** (Negative signal):
   $$\forall g \in N.\text{genres}: W_u^{\text{genre}}(g) \leftarrow W_u^{\text{genre}}(g) - 0.8$$
   $$\forall t \in N.\text{tags}: W_u^{\text{tag}}(t) \leftarrow W_u^{\text{tag}}(t) - 0.3$$
   $$W_u^{\text{author}}(N.\text{author}) \leftarrow W_u^{\text{author}}(N.\text{author}) - 0.6$$
   $$W_u^{\text{status}}(N.\text{status}) \leftarrow W_u^{\text{status}}(N.\text{status}) - 0.3$$

### 3.3 Novel Scoring Function
For unreviewed candidate novel $N$:
$$\text{Score}(N) = 2.0 \sum_{g \in N.\text{genres}} W_u^{\text{genre}}(g) + 1.0 \sum_{t \in N.\text{tags}} W_u^{\text{tag}}(t) + 1.5 \, W_u^{\text{author}}(N.\text{author}) + 0.5 \, W_u^{\text{status}}(N.\text{status})$$

### 3.4 Match Percentage & Explainable Recommendations
- **Match Score**: Scaled to 60% – 99% for positive recommendations, and 20% – 59% for low matches.
- **Explainability**: Identifies the highest-weighted attributes that triggered the recommendation:
  $$\text{Reasons} = \text{Top 3} \left( \{ g \in N.\text{genres} \mid W_u(g) > 0 \} \cup \{ t \in N.\text{tags} \mid W_u(t) > 0 \} \right)$$
  Displayed as: `⭐ Recommended based on your taste for Fantasy, Action, Cultivation`

---

## 4. Implementation Steps

1. **Dataset Normalization in `app/app.js`**:
   - Extract and preserve `tags` and `coverUrl` during catalog normalization.
2. **Preference Engine & Scoring**:
   - Add weight calculation, scoring, match percentage scaling, and explanation builder.
   - Dynamic sorting (`sortMode`: `recommended` vs `catalog`).
3. **UI Enhancements**:
   - Add Match Badge (`95% Match`) and recommendation reasons to candidate cards.
   - Add **Sort Mode** selector in filter bar (`Top Recommendations` vs `Default Catalog`).
   - Add **Taste Profile** card in the sidebar showing top positive genres/tags with score points and a reset button.
   - Display real novel cover image with placeholder fallback.
4. **Data Persistence**:
   - Persist user preferences in `app/data/users.json` via `app/backend/server.py` and synchronize with `localStorage`.
5. **Testing & Verification**:
   - Verify dynamic re-ranking upon shortlisting and skipping.
   - Verify persistence across page refresh (F5).
