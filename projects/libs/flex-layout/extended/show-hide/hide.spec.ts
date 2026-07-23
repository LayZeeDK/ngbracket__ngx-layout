/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.io/license
 */
import { CommonModule } from '@angular/common';
import { Component, ChangeDetectionStrategy, Type } from '@angular/core';
import { ComponentFixture, inject, TestBed } from '@angular/core/testing';
import {
  ɵMatchMedia as MatchMedia,
  MediaObserver,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
  SERVER_TOKEN,
  StyleUtils,
} from '@ngbracket/ngx-layout/core';

import { FlexLayoutModule } from '../../module';
import { ShowHideDirective } from '@ngbracket/ngx-layout/extended';
import {
  FlexDirective,
  LayoutAlignDirective,
  LayoutDirective,
} from '@ngbracket/ngx-layout/flex';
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

describe('hide directive', () => {
  let fixture: ComponentFixture<any>;
  let mediaController: MockMatchMedia;
  let styler: StyleUtils;

  const createTestComponent = (template: string) => {
    fixture = overrideTestComponent(TestHideComponent, template);

    // Can only Inject() AFTER TestBed.override(...)
    inject(
      [MatchMedia, StyleUtils],
      (_matchMedia: MockMatchMedia, _styler: StyleUtils) => {
        mediaController = _matchMedia;
        styler = _styler;
      },
    )();

    return fixture;
  };

  const getElementWithActivation = (
    _fixture: ComponentFixture<any>,
    selector: string,
  ) => {
    fixture = _fixture;
    return (alias?: string): HTMLElement => {
      if (alias) {
        mediaController.activate(alias);
      }
      fixture.detectChanges();

      const nodes = fixture.debugElement.queryAll(By.css(selector));
      expect(nodes.length).toEqual(1);
      return nodes[0].nativeElement;
    };
  };

  beforeEach(() => {
    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [CommonModule, FlexLayoutModule, TestHideComponent],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  afterEach(() => {
    mediaController.clearAll();
  });

  describe('without `responsive` features', () => {
    it('should initial with component not visible as default', () => {
      createTestComponent(`<div fxHide></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );
    });

    it('should initial with component visible when set to `false`', () => {
      createTestComponent(`<div fxHide="false"></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should initial with component visible when set to `0`', () => {
      createTestComponent(`<div [fxHide]="isVisible"></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture, { isVisible: 0 }),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should update styles with binding changes', () => {
      createTestComponent(`<div [fxHide]="menuHidden"></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );
      fixture.componentInstance.toggleMenu();
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
      fixture.componentInstance.toggleMenu();
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );
    });

    it('should use "block" display style when not explicitly defined', () => {
      createTestComponent(`<button [fxHide]="isHidden"></button>`);
      expectElementStyles(
        nativeElementFromFixture(fixture, { isHidden: true }),
        {
          display: 'none',
        },
        styler,
        true,
        true,
      );

      expectElementStyles(
        nativeElementFromFixture(fixture, { isHidden: false }),
        {
          display: 'none',
        },
        styler,
        true,
        false,
      );
    });

    it('should use "flex" display style when the element also has an fxLayout', () => {
      createTestComponent(`<div fxLayout [fxHide]="isHidden"></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture, { isHidden: true }),
        { display: 'none' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nativeElementFromFixture(fixture, { isHidden: false }),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should use "flex" display style when the element also has an fxLayoutAlign', () => {
      createTestComponent(
        `<div fxLayout fxLayoutAlign="start center" fxHide.xs></div>`,
      );
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );
    });
  });

  describe('with responsive features', () => {
    it('should show on `xs` viewports only when the default is included', () => {
      createTestComponent(`<div fxHide="" fxHide.xs="false"></div>`);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );
      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );
    });

    it('should preserve display and update only on activated mediaQuery', () => {
      createTestComponent(
        `<div [fxHide.xs]="isHidden" style="display:inline-block"></div>`,
      );
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'inline-block' },
        styler,
        true,
        true,
      );

      // should hide with this activation
      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      // should reset to original display style
      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'inline-block' },
        styler,
        true,
        true,
      );
    });

    it('should restore original display when disabled', () => {
      createTestComponent(
        `<div [fxHide.xs]="isHidden" style="display:inline-block"></div>`,
      );
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'inline-block' },
        styler,
        true,
        true,
      );

      // should hide with this activation
      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      // should reset to original display style
      fixture.componentInstance.isHidden = false;
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'inline-block' },
        styler,
        true,
        true,
      );
    });

    it('should restore original display when the mediaQuery deactivates', () => {
      const originalDisplay = { display: 'table' };
      createTestComponent(
        `<div [fxHide.xs]="isHidden" style="display:table"></div>`,
      );
      expectElementStyles(
        nativeElementFromFixture(fixture),
        originalDisplay,
        styler,
        true,
        true,
      );

      // should hide with this activation
      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      // should reset to original display style
      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        originalDisplay,
        styler,
        true,
        true,
      );
    });

    it('should support use of the `media` observable in templates ', () => {
      createTestComponent(`<div [fxHide]="media.isActive('xs')"></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );

      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      mediaController.activate('lg');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should support use of the `media` observable in adaptive templates ', () => {
      createTestComponent(
        `<div fxHide="false" [fxHide.md]="media.isActive('xs')"></div>`,
      );
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );

      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should hide when used with fxLayout and the ".md" breakpoint activates', () => {
      const template = `
          <div fxLayout="row" >
            <div  fxLayout="row"
                  fxLayout.md="column"
                  fxHide.md
                  class="hideOnMd">
              <div fxFlex>Col #1: First item in row</div>
              <div fxFlex>Col #1: Second item in row</div>
            </div>
            <div fxLayout="column" fxFlex>
              <div fxFlex>Col #2: First item in column</div>
              <div fxFlex>Col #2: Second item in column</div>
            </div>
          </div>
        `;
      const getActivatedElement = getElementWithActivation(
        createTestComponent(template),
        '.hideOnMd',
      );

      expectElementStyles(
        getActivatedElement(),
        { display: 'none' },
        styler,
        true,
        false,
      );
      expectElementStyles(
        getActivatedElement('md'),
        { display: 'none' },
        styler,
        true,
        true,
      );
    });

    it('should restore proper display mode when not hiding', () => {
      const template = `
              <div>
                <span fxHide.xs class="hideOnXs">Label</span>
              </div>
           `;
      const getActivatedElement = getElementWithActivation(
        createTestComponent(template),
        '.hideOnXs',
      );

      expectElementStyles(
        getActivatedElement(),
        { display: 'none' },
        styler,
        true,
        false,
      );
      expectElementStyles(
        getActivatedElement('xs'),
        { display: 'none' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        getActivatedElement('md'),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should work with overlapping breakpoint', () => {
      const template = `
              <div>
                <span fxHide></span>
                <span fxHide.lt-md class="hideOnXs">Label</span>
              </div>
           `;
      const getActivatedElement = getElementWithActivation(
        createTestComponent(template),
        '.hideOnXs',
      );

      mediaController.useOverlaps = true;
      expectElementStyles(
        getActivatedElement(),
        { display: 'none' },
        styler,
        true,
        false,
      );
      expectElementStyles(
        getActivatedElement('xs'),
        { display: 'none' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        getActivatedElement('md'),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });
  });

  describe('with fxHide.print features', () => {
    it('should hide element during print', () => {
      createTestComponent(`
          <div fxHide.print style="display: inline-block;">
            This content to be hidden ONLY when printing
          </div>
        `);

      mediaController.useOverlaps = true;
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'inline-block' },
        styler,
        true,
        true,
      );

      mediaController.activate('print');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      mediaController.activate('sm');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'inline-block' },
        styler,
        true,
        true,
      );
    });
  });

  it('should support hide and show', () => {
    createTestComponent(`
      <div fxShow fxHide.gt-sm fxHide.print style="display: inline-block;">
        This content to be shown ONLY when gt-sm
      </div>
    `);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'inline-block' },
      styler,
      true,
      true,
    );

    mediaController.activate('md', true);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'none' },
      styler,
      true,
      true,
    );

    mediaController.activate('sm', true);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'inline-block' },
      styler,
      true,
      true,
    );

    mediaController.activate('xs', true);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'inline-block' },
      styler,
      true,
      true,
    );

    mediaController.activate('print', false);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'none' },
      styler,
      true,
      true,
    );
  });

  it('should support hide and show with fxLayoutAlign', () => {
    createTestComponent(`
      <div style="height:40px; min-height:40px; display: flex;"
           fxLayout="row" fxLayoutAlign="start center"
           fxHide.print>
      </div>
    `);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'flex' },
      styler,
      true,
      true,
    );

    mediaController.activate('md', true);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'flex' },
      styler,
      true,
      true,
    );

    mediaController.activate('print', false);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'none' },
      styler,
      true,
      true,
    );

    mediaController.activate('xs', true);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'flex' },
      styler,
      true,
      true,
    );
  });

  it('should support fxHide and fxLayout', () => {
    createTestComponent(`
      <div fxLayout [fxHide.xs]="true">
        This content to be shown ONLY when gt-sm
      </div>
    `);
    mediaController.activate('xs');
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'none' },
      styler,
      true,
      true,
    );

    mediaController.activate('sm');
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'none' },
      styler,
      true,
      false,
    );

    mediaController.activate('xs');
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'none' },
      styler,
      true,
      true,
    );
  });
});

// *****************************************************************
// Template Component
// *****************************************************************

@Component({
  selector: 'test-hide-api',
  template: `<span>PlaceHolder Template HTML</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    CommonModule,
    ShowHideDirective,
    LayoutDirective,
    LayoutAlignDirective,
    FlexDirective,
  ],
})
class TestHideComponent {
  isVisible = 0;
  isHidden = true;
  menuHidden = true;

  constructor(public media: MediaObserver) {}

  toggleMenu() {
    this.menuHidden = !this.menuHidden;
  }
}
