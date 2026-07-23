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
  ɵMatchMedia as MatchMedia,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
  SERVER_TOKEN,
  StyleUtils,
} from '@ngbracket/ngx-layout/core';

import { GridModule } from '../module';
import {
  GridAreaDirective,
  GridColumnsDirective,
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

describe('grid columns parent directive', () => {
  let fixture: ComponentFixture<any>;
  let styler: StyleUtils;
  let mediaController: MockMatchMedia;
  let platform: Platform;
  let shouldRun = true;
  let createTestComponent = (template: string, styles?: any) => {
    shouldRun = true;
    fixture = overrideTestComponent(TestGridColumnsComponent, template, styles);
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
      imports: [CommonModule, GridModule, TestGridColumnsComponent],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static features', () => {
    it('should add column styles for parent', () => {
      let template = `
              <div gdColumns="100px 1fr">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-template-columns': '100px 1fr',
        },
        styler,
        true,
        true,
      );
    });

    it('should add auto column styles for parent', () => {
      let template = `
              <div gdColumns="100px 1fr auto!">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      // TODO(CaerusKaru): Firefox has an issue with auto tracks,
      // caused by rachelandrew/gridbugs#1
      if (!platform.FIREFOX) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'grid',
            'grid-auto-columns': '100px 1fr auto',
          },
          styler,
          true,
          true,
        );
      }
    });

    it('should work with inline grid', () => {
      let template = `
              <div gdColumns="100px 1fr" gdInline>
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'inline-grid',
          'grid-template-columns': '100px 1fr',
        },
        styler,
        true,
        true,
      );
    });

    it('should add dynamic columns styles', () => {
      let template = `
            <div [gdColumns]='cols'></div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-template-columns': '50px 1fr',
        },
        styler,
        true,
        true,
      );

      fixture.componentInstance.cols = '100px 1fr';

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-template-columns': '100px 1fr',
        },
        styler,
        true,
        true,
      );
    });
  });

  describe('with responsive features', () => {
    it('should add col styles for a parent', () => {
      let template = `
              <div gdColumns="100px 1fr"
                   gdColumns.xs="50px 1fr"></div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-template-columns': '100px 1fr',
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
          'grid-template-columns': '50px 1fr',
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
          'grid-template-columns': '100px 1fr',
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
  imports: [CommonModule, GridColumnsDirective, GridAreaDirective],
})
class TestGridColumnsComponent {
  cols = '50px 1fr';
}
