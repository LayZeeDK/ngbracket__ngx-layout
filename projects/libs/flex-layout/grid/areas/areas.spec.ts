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
  GridAreasDirective,
} from '@ngbracket/ngx-layout/grid';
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

describe('grid area parent directive', () => {
  let fixture: ComponentFixture<any>;
  let styler: StyleUtils;
  let mediaController: MockMatchMedia;
  let platform: Platform;
  let shouldRun = true;
  let createTestComponent = (template: string, styles?: any) => {
    shouldRun = true;
    fixture = overrideTestComponent(TestGridAreaComponent, template, styles);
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
      imports: [CommonModule, GridModule, TestGridAreaComponent],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static features', () => {
    it('should add area styles for parent', () => {
      let template = `
              <div gdAreas="header | header | sidebar | footer">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      // TODO(CaerusKaru): Edge currently has a bug with template areas
      // when they don't have columns/rows explicitly set. Remove when fixed
      if (platform.EDGE) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-template-areas': '"header" "header" "sidebar" "footer"',
        },
        styler,
        true,
        true,
      );
    });

    it('should work with inline grid', () => {
      let template = `
              <div gdAreas="header | header | sidebar | footer" gdInline>
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      // TODO(CaerusKaru): Edge currently has a bug with template areas
      // when they don't have columns/rows explicitly set. Remove when fixed
      if (platform.EDGE) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'inline-grid',
          'grid-template-areas': '"header" "header" "sidebar" "footer"',
        },
        styler,
        true,
        true,
      );
    });

    it('should work with weird spacing', () => {
      let template = `
              <div gdAreas="header| header |sidebar | footer       ">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      // TODO(CaerusKaru): Edge currently has a bug with template areas
      // when they don't have columns/rows explicitly set. Remove when fixed
      if (platform.EDGE) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-template-areas': '"header" "header" "sidebar" "footer"',
        },
        styler,
        true,
        true,
      );
    });

    it('should add dynamic area styles', () => {
      let template = `
            <div [gdAreas]='areas'></div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      // TODO(CaerusKaru): Edge currently has a bug with template areas
      // when they don't have columns/rows explicitly set. Remove when fixed
      if (platform.EDGE) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'grid-template-areas': '"sidebar" "sidebar"',
        },
        styler,
        true,
        true,
      );

      fixture.componentInstance.areas = 'header | header | sidebar';

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-template-areas': '"header" "header" "sidebar"',
        },
        styler,
        true,
        true,
      );
    });
  });

  describe('with responsive features', () => {
    it('should add row styles for a child', () => {
      let template = `
              <div gdAreas="header header header | sidebar content content | footer footer footer"
                   gdAreas.xs="header header | sidebar content | footer footer"></div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      // TODO(CaerusKaru): Edge currently has a bug with template areas
      // when they don't have columns/rows explicitly set. Remove when fixed
      if (platform.EDGE) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-template-areas':
            '"header header header" "sidebar content content" "footer footer footer"',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-template-areas':
            '"header header" "sidebar content" "footer footer"',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-template-areas':
            '"header header header" "sidebar content content" "footer footer footer"',
        },
        styler,
        true,
        true,
      );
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
  imports: [CommonModule, GridAreasDirective, GridAreaDirective],
})
class TestGridAreaComponent {
  areas = 'sidebar | sidebar';
}
