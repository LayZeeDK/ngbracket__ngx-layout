/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.io/license
 */
import { Platform } from '@angular/cdk/platform';
import { CommonModule } from '@angular/common';
import { Component, ChangeDetectionStrategy, Type } from '@angular/core';
import { ComponentFixture, inject, TestBed } from '@angular/core/testing';
import {
  SERVER_TOKEN,
  StyleUtils,
  ɵMatchMedia as MatchMedia,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
} from '@ngbracket/ngx-layout/core';

import { GridModule } from '../module';
import {
  GridAreaDirective,
  GridAutoDirective,
  GridColumnDirective,
} from '@ngbracket/ngx-layout/grid';
import { By } from '@angular/platform-browser';
import { applyCssPrefixes } from '@ngbracket/ngx-layout/_private-utils';

type StyleExpectation = Record<string, string> | string;

function nativeElementFromFixture(
  fixture: ComponentFixture<any>,
  instanceOptions?: object,
): HTMLElement {
  Object.assign(fixture.componentInstance, instanceOptions || {});
  fixture.detectChanges();

  return fixture.debugElement.children[0].nativeElement;
}

function expectElementStyles(
  element: HTMLElement,
  styles: StyleExpectation,
  styler: StyleUtils,
  inlineOnly: boolean,
  expected: boolean,
): void {
  const styleMap = typeof styles === 'string' ? { [styles]: '' } : styles;

  let allStylesMatch = Object.keys(styleMap).length !== 0;

  for (const [property, value] of Object.entries(styleMap)) {
    const actual = styler.lookupStyle(element, property, inlineOnly);
    const prefixedStyles = applyCssPrefixes({ [property]: value });
    const hasStyle =
      value === '*'
        ? actual !== ''
        : actual === value ||
          Object.entries(prefixedStyles).some(
            ([prefixedProperty, prefixedValue]) =>
              styler.lookupStyle(element, prefixedProperty, inlineOnly) ===
              prefixedValue,
          );

    allStylesMatch = allStylesMatch && hasStyle;
  }

  expect(allStylesMatch).toBe(expected);
}

function overrideTestComponent<T>(
  component: Type<T>,
  template: string,
  styles: string[] = [],
): ComponentFixture<T> {
  return TestBed.overrideComponent(component, {
    set: {
      template,
      styles,
    },
  }).createComponent(component);
}

describe('grid column child directive', () => {
  let fixture: ComponentFixture<any>;
  let styler: StyleUtils;
  let mediaController: MockMatchMedia;
  let platform: Platform;
  let shouldRun = true;
  let createTestComponent = (template: string, styles?: any) => {
    shouldRun = true;
    fixture = overrideTestComponent(TestGridColumnComponent, template, styles);
    inject(
      [StyleUtils, MatchMedia, Platform],
      (
        _styler: StyleUtils,
        _matchMedia: MockMatchMedia,
        _platform: Platform,
      ) => {
        styler = _styler;
        mediaController = _matchMedia;
        platform = _platform;

        // TODO(CaerusKaru): Grid tests won't work with Edge 14
        if (_platform.EDGE) {
          shouldRun = false;
        }
      },
    )();
  };

  beforeEach(() => {
    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [CommonModule, GridModule, TestGridColumnComponent],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static features', () => {
    it('should add column styles for children', () => {
      let template = `
              <div gdAuto>
                  <div gdColumn="span 3 / 6"></div>
                  <div gdColumn="span 2 / 6"></div>
                  <div gdColumn="span 1 / 6"></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      fixture.detectChanges();

      let nodes = fixture.debugElement.queryAll(By.css('[gdColumn]'));
      expect(nodes.length).toBe(3);

      if (false) {
        expectElementStyles(
          nodes[1].nativeElement,
          {
            'grid-column-start': 'span 2',
            'grid-column-end': '6',
          },
          styler,
          true,
          true,
        );
      } else {
        expectElementStyles(
          nodes[1].nativeElement,
          { 'grid-column': 'span 2 / 6' },
          styler,
          true,
          true,
        );
      }
    });

    it('should add dynamic column styles', () => {
      let template = `
            <div [gdColumn]='col'></div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      fixture.detectChanges();

      let colStyles = styler.lookupStyle(
        fixture.debugElement.children[0].nativeElement,
        'grid-column',
      );
      let correctCol =
        colStyles === 'apples' ||
        colStyles === 'apples / apples' ||
        colStyles === 'apples apples';

      expect(correctCol).toBe(true);

      fixture.componentInstance.col = 'oranges';
      fixture.detectChanges();

      colStyles = styler.lookupStyle(
        fixture.debugElement.children[0].nativeElement,
        'grid-column',
      );
      correctCol =
        colStyles === 'oranges' ||
        colStyles === 'oranges / oranges' ||
        colStyles === 'oranges oranges';
      expect(correctCol).toBe(true);
    });
  });

  describe('with responsive features', () => {
    it('should add row styles for a child', () => {
      let template = `
              <div gdColumn="sidebar" gdColumn.xs="footer"></div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      fixture.detectChanges();
      let colStyles = styler.lookupStyle(
        fixture.debugElement.children[0].nativeElement,
        'grid-column',
      );
      let correctCol =
        colStyles === 'sidebar' ||
        colStyles === 'sidebar / sidebar' ||
        colStyles === 'sidebar sidebar';
      expect(correctCol).toBe(true);

      mediaController.activate('xs');
      colStyles = styler.lookupStyle(
        fixture.debugElement.children[0].nativeElement,
        'grid-column',
      );
      correctCol =
        colStyles === 'footer' ||
        colStyles === 'footer / footer' ||
        colStyles === 'footer footer';
      expect(correctCol).toBe(true);

      mediaController.activate('md');
      colStyles = styler.lookupStyle(
        fixture.debugElement.children[0].nativeElement,
        'grid-column',
      );
      correctCol =
        colStyles === 'sidebar' ||
        colStyles === 'sidebar / sidebar' ||
        colStyles === 'sidebar sidebar';
      expect(correctCol).toBe(true);
    });
  });
});

// *****************************************************************
// Template Component
// *****************************************************************
@Component({
  selector: 'test-layout',
  template: `<span>PlaceHolder Template HTML</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    CommonModule,
    GridAutoDirective,
    GridColumnDirective,
    GridAreaDirective,
  ],
})
class TestGridColumnComponent {
  col = 'apples';
}
