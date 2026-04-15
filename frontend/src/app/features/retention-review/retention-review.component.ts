import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import { RecordDetailsComponent } from '../record-details/record-details.component';
import { BulkActionReviewComponent } from '../bulk-action-review/bulk-action-review.component';
import { ApiService } from '../../core/services/api.service';
import { RecordItem } from '../../core/models/interfaces';

@Component({
  selector: 'app-retention-review',
  standalone: true,
  imports: [CommonModule, FormsModule, RecordDetailsComponent, BulkActionReviewComponent],
  template: `
    <div class="rr">

      <!-- ─── HEADER ─── -->
      <div class="rr-header">
        <div class="rr-header__text">
          <h1>Retention Review</h1>
          <p>Review flagged records, validate AI recommendations, and take action safely.</p>
        </div>
        <div class="rr-header__actions">
          <button class="btn-ghost" (click)="onSavedFilters()">
            <span class="material-symbols-outlined">filter_list</span> Saved Filters
          </button>
          <button class="btn-ghost" (click)="loadRecords()">
            <span class="material-symbols-outlined">refresh</span> Refresh
          </button>
          <button class="btn-ghost" (click)="exportManifest()">
            <span class="material-symbols-outlined">download</span> Export CSV
          </button>
          <button class="btn-fill" (click)="selectAllOnPage()">
            <span class="material-symbols-outlined">layers</span> Bulk Actions
          </button>
        </div>
      </div>

      <!-- ─── AI SEARCH BANNER ─── -->
      @if (aiSearchInterpretation) {
        <div class="ai-search-banner">
          <span class="material-symbols-outlined">smart_toy</span>
          <div class="ai-search-info">
            <span class="ai-search-label">AI Search:</span>
            <span class="ai-search-text">{{ aiSearchInterpretation }}</span>
          </div>
          <button class="ai-search-clear" (click)="clearAiSearch()">
            <span class="material-symbols-outlined">close</span> Clear
          </button>
        </div>
      }

      <!-- ─── SEARCH & SORT ─── -->
      <div class="rr-search-sort">
        <div class="rr-search">
          <span class="material-symbols-outlined search-ico">search</span>
          <input type="text" [(ngModel)]="searchTerm"
            placeholder="Search by record name, type, policy, or department"
            (input)="onSearch()" />
        </div>
        <div class="rr-sort">
          <select [(ngModel)]="sortOption" (change)="onSortChange()">
            <option value="highestRisk">Sort: Highest Risk</option>
            <option value="expiryDate">Sort: Expiry Date</option>
            <option value="newest">Sort: Newest</option>
            <option value="confidence">Sort: Confidence</option>
          </select>
          <span class="material-symbols-outlined sort-chevron">expand_more</span>
        </div>
      </div>

      <!-- ─── ACTIVE FILTERS ─── -->
      <div class="rr-filters">
        <span class="rr-filters__label">Active Filters:</span>
        @if (activeDepartment) {
          <button class="pill pill-secondary" (click)="activeDepartment = ''; currentPage = 1; loadRecords()">
            {{ activeDepartment }}
            <span class="material-symbols-outlined pill-chevron">close</span>
          </button>
        }
        @for (f of filters; track f.key) {
          <button [class]="getFilterPillClass(f)" (click)="toggleFilter(f.key, f.value)">
            @if (f.dot && activeFilters[f.key]) {
              <span class="pill-dot"></span>
            }
            {{ f.label }}
            @if (f.dropdown) {
              <span class="material-symbols-outlined pill-chevron">expand_more</span>
            }
          </button>
        }
        <div class="rr-filters__sep"></div>
        <button class="rr-filters__clear" (click)="clearAllFilters()">Clear All</button>
      </div>

      <!-- ─── BULK ACTION BAR ─── -->
      @if (selectedIds.size > 0) {
        <div class="rr-bulk">
          <div class="rr-bulk__left">
            <div class="rr-bulk__count">
              <div class="rr-bulk__badge">{{ selectedIds.size }}</div>
              <span class="rr-bulk__label">Records Selected</span>
              @if (!allRecordsSelected && selectedIds.size === records.length && total > records.length) {
                <button class="rr-bulk__select-all" (click)="selectAllRecords()">
                  Select all {{ total }} records
                </button>
              }
              @if (allRecordsSelected) {
                <span class="rr-bulk__all-badge">All {{ total }} records selected</span>
              }
            </div>
            <div class="rr-bulk__div"></div>
            <div class="rr-bulk__actions">
              <button (click)="bulkAction('archive')"><span class="material-symbols-outlined">archive</span> Archive</button>
              <button class="danger" (click)="bulkAction('delete')"><span class="material-symbols-outlined">delete</span> Delete</button>
              <button (click)="bulkAction('hold')"><span class="material-symbols-outlined">lock</span> Apply Hold</button>
              <button (click)="bulkAction('review')"><span class="material-symbols-outlined">rate_review</span> Mark for Review</button>
              <button (click)="bulkAction('assign')"><span class="material-symbols-outlined">person_add</span> Assign</button>
              <button (click)="exportSelection()"><span class="material-symbols-outlined">download</span> Export Selection</button>
            </div>
          </div>
          <button class="rr-bulk__close" (click)="clearSelection()">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
      }

      <!-- ─── LEDGER TABLE ─── -->
      <div class="rr-ledger">
        <div class="rr-ledger__scroll">
          <table>
            <thead>
              <tr>
                <th class="col-chk"><input type="checkbox" [checked]="allSelected" (change)="toggleAll($event)" /></th>
                <th>Record Name</th>
                <th>Record Type</th>
                <th>Department</th>
                <th>Retention Policy</th>
                <th>Expiry Date</th>
                <th>Legal Hold</th>
                <th>Risk Level</th>
                <th>Recommended Action</th>
                <th>Confidence</th>
                <th>Status</th>
                <th>Last Accessed</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (r of records; track r.id) {
                <tr [class]="getRowClass(r)" (click)="openDrawer(r)">
                  <td class="col-chk" (click)="$event.stopPropagation()">
                    <input type="checkbox" [checked]="selectedIds.has(r.id)" (change)="toggleSelect(r.id)" />
                  </td>
                  <td>
                    <div class="name-cell">
                      <span [class]="'material-symbols-outlined name-icon ' + getIconColor(r)">{{ getFileIcon(r) }}</span>
                      <div>
                        <p class="name-cell__primary">{{ r.name }}</p>
                        <p [class]="getSubLabelClass(r)">{{ getSubLabel(r) }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="cell-md">{{ r.recordType }}</td>
                  <td class="cell-md">{{ r.department }}</td>
                  <td class="cell-policy">{{ r.policy?.name || 'Unassigned' }}</td>
                  <td [class]="isExpired(r) ? 'cell-md cell-urgent' : 'cell-md'">{{ r.expiryDate || '—' }}</td>
                  <td><span [class]="r.legalHold ? 'tag tag-hold-yes' : 'tag tag-hold-no'">{{ r.legalHold ? 'Yes' : 'No' }}</span></td>
                  <td><span [class]="getRiskTagClass(r)">{{ r.riskLevel }}</span></td>
                  <td><span [class]="getActionTagClass(r)">{{ r.recommendations?.[0]?.suggestedAction || 'Review' }}</span></td>
                  <td>
                    <div class="conf-cell">
                      <div class="conf-track">
                        <div [class]="'conf-fill ' + getConfFillClass(r)" [style.width.%]="r.recommendations?.[0]?.confidenceScore || 0"></div>
                      </div>
                      <span [class]="'conf-pct ' + getConfPctClass(r)">{{ r.recommendations?.[0]?.confidenceScore || 0 }}%</span>
                    </div>
                  </td>
                  <td><span [class]="getStatusTagClass(r)">{{ r.status }}</span></td>
                  <td class="cell-last">{{ getRelativeTime(r.lastAccessed) }}</td>
                  <td class="cell-link" (click)="$event.stopPropagation()">
                    <button class="row-link" (click)="openDrawer(r)">
                      {{ r.riskLevel === 'High' || r.riskLevel === 'Critical' ? 'Open AI Analysis' : 'View Details' }}
                      <span class="material-symbols-outlined">{{ r.riskLevel === 'High' || r.riskLevel === 'Critical' ? 'open_in_new' : 'visibility' }}</span>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- PAGINATION -->
        <div class="rr-pg">
          <span class="rr-pg__info">Showing {{ pageStart }}-{{ pageEnd }} of {{ total | number }} results</span>
          <div class="rr-pg__controls">
            <button class="pg-arrow" [disabled]="currentPage <= 1" (click)="goToPage(currentPage - 1)">
              <span class="material-symbols-outlined">chevron_left</span>
            </button>
            @for (p of visiblePages; track $index) {
              @if (p === -1) {
                <span class="pg-dots">...</span>
              } @else {
                <button class="pg-num" [class.active]="p === currentPage" (click)="goToPage(p)">{{ p }}</button>
              }
            }
            <button class="pg-arrow" [disabled]="currentPage >= totalPages" (click)="goToPage(currentPage + 1)">
              <span class="material-symbols-outlined">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      <!-- ─── SIDE PANEL ─── -->
      @if (selectedRecord) {
        <app-record-details [record]="selectedRecord" (close)="selectedRecord = null" (actionTaken)="onActionTaken()" />
      }

      <!-- ─── BULK ACTION REVIEW MODAL ─── -->
      @if (bulkReviewRecords) {
        <app-bulk-action-review
          [records]="bulkReviewRecords"
          [action]="bulkReviewAction"
          (confirmed)="onBulkConfirmed($event)"
          (cancelled)="closeBulkReview()"
          (sendForReview)="onBulkSendForReview($event)"
        />
      }
    </div>
  `,
  styles: [`
    /* ═══════════════════════════════════════════════════
       Stitch Design Tokens (hardcoded for reliability)
       primary            #000000
       on-surface         #191c1e
       surface            #f7f9fb
       error              #ba1a1a
       secondary          #505f76
       on-tertiary-ctr    #98805d
       surface-ctr-high   #e6e8ea
       surface-ctr        #eceef0
       surface-ctr-low    #f2f4f6
       surface-ctr-lowest #ffffff
       outline-variant    #c6c6cd
       on-surface-variant #45464d
       on-secondary-ctr   #54647a
       primary-container  #111c2d
       secondary-ctr      #d0e1fb
       error-container    #ffdad6
       on-error-ctr       #93000a
       tertiary-fixed     #fcdeb5
       on-tertiary-fixed  #271901
       tertiary-fixed-dim #dec29a
       surface-ctr-highest #e0e3e5
       outline            #76777d
       ═══════════════════════════════════════════════════ */

    :host { display: block; }

    .rr {
      max-width: 1520px;
      margin: 0 auto;
      padding: 32px;
      font-family: 'Inter', sans-serif;
      color: #191c1e;
    }

    /* ─── HEADER ─── */
    .rr-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 24px;
    }

    .rr-header__text {
      h1 {
        font-family: 'Manrope', sans-serif;
        font-size: 30px;
        font-weight: 800;
        letter-spacing: -0.5px;
        color: #191c1e;
        margin: 0 0 4px;
      }
      p {
        font-size: 14px;
        color: #505f76;
        margin: 0;
      }
    }

    .rr-header__actions {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }

    .btn-ghost {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: transparent;
      color: #191c1e;
      border: 1px solid #c6c6cd;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      transition: background 0.15s;
      .material-symbols-outlined { font-size: 18px; }
      &:hover { background: #f2f4f6; }
    }

    .btn-fill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: #000;
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
      transition: opacity 0.15s;
      .material-symbols-outlined { font-size: 18px; }
      &:hover { opacity: 0.9; }
    }

    /* ─── AI SEARCH BANNER ─── */
    .ai-search-banner {
      display: flex; align-items: center; gap: 12px;
      padding: 12px 16px; margin-bottom: 16px;
      background: linear-gradient(135deg, #f0f4ff 0%, #e8f0fe 100%);
      border: 1px solid rgba(0,0,0,0.08); border-radius: 12px;
      border-left: 4px solid #111c2d;
    }
    .ai-search-banner > .material-symbols-outlined {
      font-size: 20px; color: #111c2d;
    }
    .ai-search-info { flex: 1; display: flex; align-items: center; gap: 6px; }
    .ai-search-label {
      font-size: 11px; font-weight: 700; color: #111c2d;
      text-transform: uppercase; letter-spacing: 0.05em;
    }
    .ai-search-text { font-size: 13px; color: #334155; font-weight: 500; }
    .ai-search-clear {
      display: flex; align-items: center; gap: 4px;
      background: none; border: 1px solid rgba(0,0,0,0.15); border-radius: 8px;
      padding: 4px 10px; font-size: 11px; font-weight: 600; color: #64748b;
      cursor: pointer; font-family: inherit;
    }
    .ai-search-clear:hover { border-color: #000; color: #000; }
    .ai-search-clear .material-symbols-outlined { font-size: 14px; }

    /* ─── SEARCH & SORT ─── */
    .rr-search-sort {
      display: flex;
      gap: 16px;
      margin-bottom: 16px;
    }

    .rr-search {
      position: relative;
      flex: 1;
      .search-ico {
        position: absolute;
        left: 12px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 18px;
        color: #76777d;
      }
      input {
        width: 100%;
        padding: 10px 16px 10px 40px;
        background: #fff;
        border: 1px solid rgba(198, 198, 205, 0.3);
        border-radius: 8px;
        font-size: 14px;
        font-family: inherit;
        color: #191c1e;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
        outline: none;
        transition: border-color 0.15s, box-shadow 0.15s;
        &::placeholder { color: #76777d; }
        &:focus {
          border-color: #000;
          box-shadow: 0 0 0 1px #000;
        }
      }
    }

    .rr-sort {
      position: relative;
      min-width: 160px;
      select {
        width: 100%;
        padding: 10px 36px 10px 16px;
        background: #fff;
        border: 1px solid rgba(198, 198, 205, 0.3);
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        font-family: inherit;
        color: #191c1e;
        appearance: none;
        cursor: pointer;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
        outline: none;
        &:focus { border-color: #000; box-shadow: 0 0 0 1px #000; }
      }
      .sort-chevron {
        position: absolute;
        right: 12px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 18px;
        color: #76777d;
        pointer-events: none;
      }
    }

    /* ─── FILTER PILLS ─── */
    .rr-filters {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 24px;
    }

    .rr-filters__label {
      font-size: 10px;
      font-weight: 700;
      color: #505f76;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin-right: 2px;
    }

    .pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      border: 1px solid transparent;
      transition: filter 0.15s, opacity 0.15s;
      &:hover { filter: brightness(0.95); }
    }

    .pill-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #ba1a1a;
    }

    .pill-chevron {
      font-size: 12px !important;
    }

    .pill-error        { background: #ffdad6; color: #93000a; }
    .pill-tertiary     { background: #fcdeb5; color: #271901; }
    .pill-secondary    { background: #d0e1fb; color: #54647a; }
    .pill-neutral      { background: #e6e8ea; color: #45464d; }
    .pill-outlined     { background: transparent; border-color: #c6c6cd; color: #45464d; }
    .pill-inactive     { background: transparent; border-color: #c6c6cd; color: #76777d; opacity: 0.65; }

    .rr-filters__sep {
      width: 1px;
      height: 16px;
      background: #c6c6cd;
      margin: 0 4px;
    }

    .rr-filters__clear {
      background: none;
      border: none;
      color: #000;
      font-size: 11px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      text-decoration: underline;
      text-underline-offset: 4px;
      text-decoration-thickness: 2px;
      padding: 4px 8px;
      border-radius: 4px;
      transition: background 0.12s;
      &:hover { background: rgba(0, 0, 0, 0.04); }
    }

    /* ─── BULK ACTION BAR ─── */
    .rr-bulk {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px;
      background: #111c2d;
      color: #fff;
      border-radius: 8px;
      box-shadow: 0 8px 24px rgba(17, 28, 45, 0.25);
      margin-bottom: 24px;
      animation: bulkSlide 0.2s ease-out;
    }

    @keyframes bulkSlide {
      from { opacity: 0; transform: translateY(-6px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    .rr-bulk__left {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .rr-bulk__count {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-left: 8px;
    }

    .rr-bulk__badge {
      width: 20px;
      height: 20px;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 700;
    }

    .rr-bulk__label {
      font-size: 12px;
      font-weight: 600;
    }

    .rr-bulk__div {
      width: 1px;
      height: 20px;
      background: rgba(255, 255, 255, 0.2);
    }

    .rr-bulk__actions {
      display: flex;
      gap: 8px;
      button {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        font-size: 12px;
        font-weight: 700;
        font-family: inherit;
        color: #fff;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.05);
        border-radius: 8px;
        cursor: pointer;
        transition: background 0.15s;
        .material-symbols-outlined { font-size: 16px; }
        &:hover { background: rgba(255, 255, 255, 0.2); }
        &.danger:hover { background: rgba(186, 26, 26, 0.8); }
      }
    }

    .rr-bulk__select-all {
      background: rgba(255, 255, 255, 0.15);
      border: 1px dashed rgba(255, 255, 255, 0.4);
      color: #d0e1fb;
      font-size: 12px;
      font-weight: 700;
      font-family: inherit;
      padding: 4px 12px;
      border-radius: 6px;
      cursor: pointer;
      margin-left: 8px;
      transition: background 0.15s, border-color 0.15s;
      &:hover {
        background: rgba(255, 255, 255, 0.25);
        border-color: rgba(255, 255, 255, 0.7);
        color: #fff;
      }
    }

    .rr-bulk__all-badge {
      font-size: 11px;
      font-weight: 700;
      color: #a8d4a0;
      background: rgba(168, 212, 160, 0.15);
      padding: 3px 10px;
      border-radius: 6px;
      margin-left: 8px;
    }

    .rr-bulk__close {
      background: none;
      border: none;
      color: rgba(255, 255, 255, 0.6);
      cursor: pointer;
      padding: 4px 8px;
      transition: color 0.15s;
      .material-symbols-outlined { font-size: 20px; }
      &:hover { color: #fff; }
    }

    /* ─── LEDGER TABLE ─── */
    .rr-ledger {
      background: #fff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 12px 32px rgba(25, 28, 30, 0.04);
      border: 1px solid rgba(198, 198, 205, 0.1);
    }

    .rr-ledger__scroll {
      overflow-x: auto;
      &::-webkit-scrollbar { width: 6px; height: 6px; }
      &::-webkit-scrollbar-track { background: transparent; }
      &::-webkit-scrollbar-thumb { background: #e0e3e5; border-radius: 10px; }
    }

    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: auto;
      min-width: 1400px;
    }

    thead tr {
      background: #e6e8ea;
    }

    th {
      padding: 16px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #45464d;
      text-align: left;
      white-space: nowrap;
    }

    .col-chk {
      width: 40px;
      text-align: center;
      input[type="checkbox"] {
        width: 16px;
        height: 16px;
        accent-color: #000;
        cursor: pointer;
        border-radius: 3px;
      }
    }

    tbody {
      tr {
        border-bottom: 1px solid #eceef0;
        cursor: pointer;
        transition: background 0.12s;
        &:hover { background: #f2f4f6; }
        &:last-child { border-bottom: none; }
      }
    }

    td {
      padding: 16px;
      font-size: 13px;
      white-space: nowrap;
      vertical-align: middle;
    }

    .row-risk-high {
      border-left: 4px solid #ba1a1a;
    }

    .row-risk-critical {
      border-left: 4px solid #ba1a1a;
      background: rgba(255, 218, 214, 0.05);
    }

    .row-expiring {
      border-left: 4px solid #dec29a;
    }

    .row-default {
      border-left: 4px solid transparent;
    }

    /* ─── NAME CELL ─── */
    .name-cell {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .name-icon {
      font-size: 22px;
    }

    .icon-slate  { color: #76777d; }
    .icon-error  { color: #ba1a1a; }

    .name-cell__primary {
      font-size: 14px;
      font-weight: 600;
      color: #191c1e;
      margin: 0;
    }

    .sub-label {
      font-size: 10px;
      margin: 2px 0 0;
    }

    .sub-error {
      color: #ba1a1a;
      font-weight: 700;
      text-transform: uppercase;
    }

    .sub-tertiary {
      color: #98805d;
      font-weight: 700;
      text-transform: uppercase;
    }

    .sub-critical {
      color: #ba1a1a;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: -0.02em;
    }

    .sub-muted {
      color: #505f76;
      font-weight: 500;
    }

    /* ─── TABLE CELL VARIANTS ─── */
    .cell-md {
      font-size: 14px;
      font-weight: 500;
    }

    .cell-urgent {
      color: #ba1a1a;
      font-weight: 700;
    }

    .cell-policy {
      font-size: 12px;
      font-weight: 500;
      color: #505f76;
    }

    .cell-last {
      font-size: 12px;
      font-weight: 500;
      color: #505f76;
    }

    .cell-link {
      text-align: right;
    }

    /* ─── TAGS / BADGES ─── */
    .tag {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .tag-hold-yes { background: #d0e1fb; color: #54647a; }
    .tag-hold-no  { background: #eceef0; color: #45464d; }

    .tag-risk-high     { background: #ffdad6; color: #93000a; }
    .tag-risk-critical { background: #ffdad6; color: #93000a; }
    .tag-risk-medium   { background: #e0e3e5; color: #45464d; }
    .tag-risk-low      { background: #eceef0; color: #45464d; }

    .tag-action-critical { background: #ba1a1a; color: #fff; }
    .tag-action-primary  { background: #111c2d; color: #fff; }
    .tag-action-neutral  { background: #e6e8ea; color: #45464d; }

    .tag-status-flagged    { background: #d0e1fb; color: #54647a; }
    .tag-status-pending    { background: #d0e1fb; color: #54647a; }
    .tag-status-validated  { background: #eceef0; color: #45464d; }
    .tag-status-approved   { background: #eceef0; color: #45464d; }
    .tag-status-violation  { background: #ffdad6; color: #93000a; }
    .tag-status-expired    { background: #ffdad6; color: #93000a; }
    .tag-status-default    { background: #eceef0; color: #45464d; }

    /* ─── CONFIDENCE CELL ─── */
    .conf-cell {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .conf-track {
      width: 48px;
      height: 6px;
      background: #e2e8f0;
      border-radius: 9999px;
      overflow: hidden;
    }

    .conf-fill {
      height: 100%;
      border-radius: 9999px;
      transition: width 0.3s ease;
    }

    .conf-fill-primary { background: #000; }
    .conf-fill-error   { background: #ba1a1a; }

    .conf-pct {
      font-size: 12px;
      font-weight: 700;
      min-width: 28px;
      text-align: right;
    }

    .conf-pct-error {
      color: #ba1a1a;
    }

    /* ─── ROW LINK ─── */
    .row-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: none;
      border: none;
      color: #000;
      font-size: 12px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      padding: 0;
      transition: text-decoration 0.12s;
      .material-symbols-outlined { font-size: 14px; }
      &:hover { text-decoration: underline; }
    }

    /* ─── PAGINATION ─── */
    .rr-pg {
      padding: 16px;
      background: #f2f4f6;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .rr-pg__info {
      font-size: 12px;
      font-weight: 500;
      color: #505f76;
    }

    .rr-pg__controls {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .pg-arrow {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      padding: 0;
      background: transparent;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      transition: background 0.12s;
      .material-symbols-outlined { font-size: 18px; color: #191c1e; }
      &:hover:not(:disabled) { background: #e6e8ea; }
      &:disabled { opacity: 0.3; cursor: default; }
    }

    .pg-num {
      width: 32px;
      height: 32px;
      border: none;
      background: transparent;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 700;
      font-family: inherit;
      color: #191c1e;
      cursor: pointer;
      transition: background 0.12s;
      &:hover { background: #e6e8ea; }
      &.active {
        background: #000;
        color: #fff;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
      }
    }

    .pg-dots {
      padding: 0 8px;
      color: #76777d;
      font-size: 13px;
      user-select: none;
    }

    /* ─── RESPONSIVE ─── */
    @media (max-width: 1100px) {
      .rr { padding: 24px 16px; }
      .rr-header {
        flex-direction: column;
        gap: 16px;
      }
      .rr-header__actions {
        flex-wrap: wrap;
      }
    }
    @media (max-width: 768px) {
      .rr-search-sort { flex-direction: column; }
      .rr-bulk__actions { flex-wrap: wrap; }
    }
  `],
})
export class RetentionReviewComponent implements OnInit {
  records: RecordItem[] = [];
  total = 0;
  totalPages = 1;
  currentPage = 1;
  pageSize = 12;
  searchTerm = '';
  sortOption = 'highestRisk';
  selectedIds = new Set<string>();
  allRecordsSelected = false;
  selectedRecord: RecordItem | null = null;
  bulkReviewRecords: RecordItem[] | null = null;
  bulkReviewAction = '';
  activeFilters: Record<string, boolean> = {};

  filters = [
    { key: 'highRisk', label: 'High Risk', value: 'High', style: 'pill-error', dot: true, dropdown: false },
    { key: 'expiringSoon', label: 'Expiring Soon', value: 'Expiring Soon', style: 'pill-tertiary', dot: false, dropdown: false },
    { key: 'legalHold', label: 'Legal Hold', value: 'true', style: 'pill-secondary', dot: false, dropdown: false },
    { key: 'missingMetadata', label: 'Missing Metadata', value: 'Missing Metadata', style: 'pill-neutral', dot: false, dropdown: false },
    { key: 'policyMismatch', label: 'Policy Mismatch', value: 'Policy Mismatch', style: 'pill-neutral', dot: false, dropdown: false },
    { key: 'deleteEligible', label: 'Delete Eligible', value: 'Delete Eligible', style: 'pill-neutral', dot: false, dropdown: false },
    { key: 'archiveEligible', label: 'Archive Eligible', value: 'Archive Eligible', style: 'pill-neutral', dot: false, dropdown: false },
    { key: 'department', label: 'Department', value: '', style: 'pill-outlined', dot: false, dropdown: true },
    { key: 'recordType', label: 'Record Type', value: '', style: 'pill-outlined', dot: false, dropdown: true },
  ];

  activeDepartment = '';

  constructor(private api: ApiService, private route: ActivatedRoute) {}

  aiSearchQuery = '';
  aiSearchInterpretation = '';

  private readonly statusFilterMap: Record<string, string> = {
    'Expiring Soon': 'expiringSoon',
    'Missing Metadata': 'missingMetadata',
    'Policy Mismatch': 'policyMismatch',
    'Delete Eligible': 'deleteEligible',
    'Archive Eligible': 'archiveEligible',
  };

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.activeFilters = {};
      this.activeDepartment = '';

      if (params['aiSearch']) {
        this.aiSearchQuery = params['aiSearch'];
        this.runAiSearch(params['aiSearch']);
        return;
      }

      if (params['riskLevel']) {
        this.activeFilters['highRisk'] = true;
      }
      if (params['status']) {
        const filterKey = this.statusFilterMap[params['status']];
        if (filterKey) {
          this.activeFilters[filterKey] = true;
        }
      }
      if (params['department']) {
        this.activeDepartment = params['department'];
      }
      if (params['legalHold'] === 'true') {
        this.activeFilters['legalHold'] = true;
      }

      this.loadRecords();
    });
  }

  clearAiSearch(): void {
    this.aiSearchQuery = '';
    this.aiSearchInterpretation = '';
    this.searchTerm = '';
    this.activeFilters = {};
    this.activeDepartment = '';
    this.loadRecords();
  }

  runAiSearch(query: string): void {
    this.api.aiSearch(query).subscribe({
      next: (result) => {
        this.aiSearchInterpretation = result.interpretation || query;
        this.records = result.records || [];
        this.total = result.totalResults || this.records.length;
        this.totalPages = 1;
        this.searchTerm = query;
      },
      error: () => { this.loadRecords(); },
    });
  }

  buildFilterParams(): Record<string, string> {
    const params: Record<string, string> = {};
    if (this.searchTerm) params['search'] = this.searchTerm;
    if (this.activeFilters['highRisk']) params['riskLevel'] = 'High';
    if (this.activeFilters['legalHold']) params['legalHold'] = 'true';
    if (this.activeFilters['expiringSoon']) params['status'] = 'Expiring Soon';
    if (this.activeFilters['missingMetadata']) params['status'] = 'Missing Metadata';
    if (this.activeFilters['policyMismatch']) params['status'] = 'Policy Mismatch';
    if (this.activeFilters['deleteEligible']) params['status'] = 'Delete Eligible';
    if (this.activeFilters['archiveEligible']) params['status'] = 'Archive Eligible';
    if (this.activeDepartment) params['department'] = this.activeDepartment;
    return params;
  }

  loadRecords(): void {
    const params = this.buildFilterParams();
    params['page'] = String(this.currentPage);
    params['limit'] = String(this.pageSize);
    if (this.sortOption) params['sort'] = this.sortOption;

    this.api.getRecords(params).subscribe((data) => {
      this.records = data.records;
      this.total = data.total;
      this.totalPages = data.totalPages;
    });
  }

  /* ─── COMPUTED GETTERS ─── */

  get pageStart(): number {
    return this.total === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1;
  }

  get pageEnd(): number {
    return Math.min(this.currentPage * this.pageSize, this.total);
  }

  get allSelected(): boolean {
    return this.records.length > 0 && this.records.every((r) => this.selectedIds.has(r.id));
  }

  get visiblePages(): number[] {
    const pages: number[] = [];
    if (this.totalPages <= 7) {
      for (let i = 1; i <= this.totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (this.currentPage > 3) pages.push(-1);
    const start = Math.max(2, this.currentPage - 1);
    const end = Math.min(this.totalPages - 1, this.currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (this.currentPage < this.totalPages - 2) pages.push(-1);
    pages.push(this.totalPages);
    return pages;
  }

  /* ─── ROW / CELL HELPERS ─── */

  getRowClass(r: RecordItem): string {
    if (r.riskLevel === 'Critical') return 'row-risk-critical';
    if (r.riskLevel === 'High') return 'row-risk-high';
    if (r.status?.toLowerCase().includes('expiring')) return 'row-expiring';
    return 'row-default';
  }

  getFileIcon(r: RecordItem): string {
    const ext = (r.name || '').split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return 'picture_as_pdf';
    if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') return 'summarize';
    if (ext === 'log') return r.riskLevel === 'Critical' ? 'warning' : 'summarize';
    return 'description';
  }

  getIconColor(r: RecordItem): string {
    if (r.riskLevel === 'Critical') return 'icon-error';
    return 'icon-slate';
  }

  getSubLabel(r: RecordItem): string {
    const s = (r.status || '').toLowerCase();
    if (s.includes('policy mismatch') || (r.recommendations?.[0]?.policyMismatches?.length ?? 0) > 0) return 'Policy Mismatch';
    if (s.includes('expiring')) return 'Expiring Soon';
    if (r.riskLevel === 'Critical') return 'Critical: ' + (r.sensitivity || r.recordType);
    if (r.status) return r.status;
    return r.recordType;
  }

  getSubLabelClass(r: RecordItem): string {
    const s = (r.status || '').toLowerCase();
    if (s.includes('policy mismatch') || (r.recommendations?.[0]?.policyMismatches?.length ?? 0) > 0) return 'sub-label sub-error';
    if (s.includes('expiring')) return 'sub-label sub-tertiary';
    if (r.riskLevel === 'Critical') return 'sub-label sub-critical';
    return 'sub-label sub-muted';
  }

  isExpired(r: RecordItem): boolean {
    if (!r.expiryDate) return false;
    return new Date(r.expiryDate) < new Date();
  }

  getRiskTagClass(r: RecordItem): string {
    const lvl = (r.riskLevel || 'low').toLowerCase();
    return 'tag tag-risk-' + lvl;
  }

  getActionTagClass(r: RecordItem): string {
    const action = (r.recommendations?.[0]?.suggestedAction || '').toLowerCase();
    if (action.includes('delete') || action.includes('immediate')) return 'tag tag-action-critical';
    if (action.includes('review') || action.includes('retain')) return 'tag tag-action-primary';
    return 'tag tag-action-neutral';
  }

  getConfFillClass(r: RecordItem): string {
    const score = r.recommendations?.[0]?.confidenceScore || 0;
    return score < 30 ? 'conf-fill-error' : 'conf-fill-primary';
  }

  getConfPctClass(r: RecordItem): string {
    const score = r.recommendations?.[0]?.confidenceScore || 0;
    return score < 30 ? 'conf-pct-error' : '';
  }

  getStatusTagClass(r: RecordItem): string {
    const s = (r.status || '').toLowerCase().replace(/\s+/g, '');
    switch (s) {
      case 'flagged': return 'tag tag-status-flagged';
      case 'pending': case 'pendingreview': return 'tag tag-status-pending';
      case 'validated': case 'approved': return 'tag tag-status-validated';
      case 'violation': case 'expired': return 'tag tag-status-violation';
      default: return 'tag tag-status-default';
    }
  }

  getFilterPillClass(f: { key: string; style: string; dropdown: boolean }): string {
    if (f.dropdown) return 'pill ' + f.style;
    if (!this.activeFilters[f.key]) return 'pill pill-inactive';
    return 'pill ' + f.style;
  }

  getRelativeTime(dateStr: string): string {
    if (!dateStr) return '—';
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'In the future';
    if (diffDays < 1) return 'Today';
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return diffDays + ' days ago';
    if (diffDays < 14) return '1 week ago';
    if (diffDays < 30) return Math.floor(diffDays / 7) + ' weeks ago';
    if (diffDays < 60) return '1 month ago';
    if (diffDays < 365) return Math.floor(diffDays / 30) + ' months ago';
    if (diffDays < 730) return '1 year ago';
    return Math.floor(diffDays / 365) + ' years ago';
  }

  /* ─── USER ACTIONS ─── */

  onSearch(): void {
    this.currentPage = 1;
    this.loadRecords();
  }

  onSortChange(): void {
    this.currentPage = 1;
    this.loadRecords();
  }

  onSavedFilters(): void {
    this.clearAllFilters();
    this.activeFilters['highRisk'] = true;
    this.currentPage = 1;
    this.loadRecords();
  }

  toggleFilter(key: string, _value: string): void {
    this.activeFilters[key] = !this.activeFilters[key];
    this.currentPage = 1;
    this.loadRecords();
  }

  clearAllFilters(): void {
    this.activeFilters = {};
    this.activeDepartment = '';
    this.currentPage = 1;
    this.loadRecords();
  }

  toggleSelect(id: string): void {
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
    this.allRecordsSelected = false;
  }

  toggleAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.records.forEach((r) => this.selectedIds.add(r.id));
    } else {
      this.selectedIds.clear();
      this.allRecordsSelected = false;
    }
  }

  selectAllOnPage(): void {
    this.records.forEach((r) => this.selectedIds.add(r.id));
  }

  selectAllRecords(): void {
    const params = this.buildFilterParams();
    this.api.getAllRecordIds(params).subscribe((data) => {
      data.ids.forEach((id) => this.selectedIds.add(id));
      this.allRecordsSelected = true;
    });
  }

  clearSelection(): void {
    this.selectedIds.clear();
    this.allRecordsSelected = false;
  }

  openDrawer(record: RecordItem): void {
    this.selectedRecord = record;
  }

  bulkAction(action: string): void {
    const ids = Array.from(this.selectedIds);
    const visibleSelected = this.records.filter(r => ids.includes(r.id));
    if (ids.length > visibleSelected.length) {
      const placeholders: RecordItem[] = ids
        .filter(id => !visibleSelected.find(r => r.id === id))
        .map(id => ({ id, name: '(record on another page)', recordType: '', department: '', riskLevel: 'Medium', status: '', legalHold: false } as RecordItem));
      this.bulkReviewRecords = [...visibleSelected, ...placeholders];
    } else {
      this.bulkReviewRecords = visibleSelected;
    }
    this.bulkReviewAction = action;
  }

  onBulkConfirmed(event: { action: string; ids: string[] }): void {
    this.api.bulkAction(event.ids, event.action).subscribe(() => {
      this.selectedIds.clear();
      this.bulkReviewRecords = null;
      this.bulkReviewAction = '';
      this.loadRecords();
    });
  }

  closeBulkReview(): void {
    this.bulkReviewRecords = null;
    this.bulkReviewAction = '';
  }

  onBulkSendForReview(ids: string[]): void {
    this.api.bulkAction(ids, 'review').subscribe(() => {
      this.selectedIds.clear();
      this.bulkReviewRecords = null;
      this.bulkReviewAction = '';
      this.loadRecords();
    });
  }

  exportSelection(): void {
    const allOnCurrentPage = Array.from(this.selectedIds).every(id => this.records.find(r => r.id === id));
    if (allOnCurrentPage) {
      this.downloadCsv(this.records.filter(r => this.selectedIds.has(r.id)), 'retention_selection.csv');
    } else {
      this.api.getRecords({ limit: '9999' }).subscribe((data) => {
        const selected = data.records.filter(r => this.selectedIds.has(r.id));
        this.downloadCsv(selected, 'retention_selection.csv');
      });
    }
  }

  private downloadCsv(records: RecordItem[], filename: string): void {
    const headers = ['Record Name', 'Type', 'Department', 'Policy', 'Expiry', 'Legal Hold', 'Risk', 'Confidence', 'Action'];
    const rows = records.map((r) => [
      r.name, r.recordType, r.department, r.policy?.name || '',
      r.expiryDate || '', r.legalHold ? 'Yes' : 'No', r.riskLevel,
      r.recommendations?.[0]?.confidenceScore ?? '', r.recommendations?.[0]?.suggestedAction ?? '',
    ]);
    const csv = [headers, ...rows].map((row) => row.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.loadRecords();
  }

  exportManifest(): void {
    const params: Record<string, string> = { limit: '9999' };
    this.api.getRecords(params).subscribe((data) => {
      const headers = ['Record Name', 'Type', 'Department', 'Policy', 'Expiry', 'Legal Hold', 'Risk', 'Confidence', 'Action'];
      const rows = data.records.map((r) => [
        r.name, r.recordType, r.department, r.policy?.name || '',
        r.expiryDate || '', r.legalHold ? 'Yes' : 'No', r.riskLevel,
        r.recommendations?.[0]?.confidenceScore ?? '', r.recommendations?.[0]?.suggestedAction ?? '',
      ]);
      const csv = [headers, ...rows].map((row) => row.map((c) => `"${c}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'retention_manifest.csv';
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  finalizeBatch(): void {
    const ids = this.records.map((r) => r.id);
    this.api.bulkAction(ids, 'finalize').subscribe(() => this.loadRecords());
  }

  onActionTaken(): void {
    this.selectedRecord = null;
    this.loadRecords();
  }
}
