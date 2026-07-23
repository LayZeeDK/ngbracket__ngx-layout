/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.io/license
 */
import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  Component,
  Directive,
  OnInit,
  PLATFORM_ID,
  ChangeDetectionStrategy,
  Type,
} from '@angular/core';
import { ComponentFixture, inject, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule, MatLabel } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { FlexLayoutModule } from '@ngbracket/ngx-layout';
import { ShowHideDirective } from '@ngbracket/ngx-layout/extended';
import {
  FlexDirective,
  LayoutAlignDirective,
  LayoutDirective,
} from '@ngbracket/ngx-layout/flex';

import {
  ɵMatchMedia as MatchMedia,
  MediaObserver,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
  SERVER_TOKEN,
  StyleUtils,
} from '@ngbracket/ngx-layout/core';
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

describe('show directive', () => {
  let fixture: ComponentFixture<any>;
  let mediaController: MockMatchMedia;
  let styler: StyleUtils;
  let platformId: object;
  const createTestComponent = (template: string) => {
    fixture = overrideTestComponent(TestShowComponent, template);

    // Can only Inject() AFTER TestBed.override(...)
    inject(
      [MatchMedia, StyleUtils, PLATFORM_ID],
      (
        _matchMedia: MockMatchMedia,
        _styler: StyleUtils,
        _platformId: object,
      ) => {
        mediaController = _matchMedia;
        styler = _styler;
        platformId = _platformId;
      },
    )();

    return fixture;
  };

  beforeEach(() => {
    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [
        CommonModule,
        MatFormFieldModule,
        FlexLayoutModule,
        FormsModule,
        MatSelectModule,
        MatLabel,
        TestShowComponent,
      ],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
        provideNoopAnimations(),
      ],
    });
  });

  afterEach(() => {
    mediaController.clearAll();
  });

  describe('without `responsive` features', () => {
    it('should initial with component visible as default', () => {
      createTestComponent(`<div fxShow></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should initial with component not visible when set to `false`', () => {
      createTestComponent(`<div fxShow="false"></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );
    });

    it('should initial with component not visible when set to `0`', () => {
      createTestComponent(`<div [fxShow]="isVisible"></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      fixture.componentInstance.isVisible = true;
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should update styles with binding changes', () => {
      createTestComponent(`<div [fxShow]="menuOpen" fxShow.xs="true"></div>`);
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
      fixture.componentInstance.toggleMenu();
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should use "block" display style when not explicitly defined', () => {
      createTestComponent(`<button fxShow></button>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should use "flex" display style when the element also has an fxLayout', () => {
      createTestComponent(`<div fxLayout fxShow></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'flex' },
        styler,
        true,
        true,
      );
    });
  });

  describe('with responsive features', () => {
    it('should hide on `xs` viewports only', () => {
      createTestComponent(`<div fxShow fxShow.xs="false"></div>`);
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

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });

    it('should hide when fallbacks are configured to hide on `gt-xs` viewports', () => {
      createTestComponent(`<div fxShow fxShow.gt-xs="false"></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );

      mediaController.activate('md', true);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );
    });

    it('should support use of the `media` observable in templates ', () => {
      createTestComponent(`<div [fxShow]="media.isActive('xs')"></div>`);

      mediaController.useOverlaps = true;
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

      mediaController.activate('gt-md');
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
        `<div [fxShow.xs]="!isHidden" style="display:inline-block"></div>`,
      );
      fixture.componentInstance.isHidden = false;

      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'inline-block' },
        styler,
        true,
        true,
      );

      // should hide with this activation and setting
      mediaController.activate('xs');
      fixture.componentInstance.isHidden = true;
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );
    });

    it('should restore display when not enabled', () => {
      const visibleStyle = { display: 'inline-block' };
      createTestComponent(
        `<div [fxShow.xs]="!isHidden" style="display:inline-block"></div>`,
      );
      fixture.componentInstance.isHidden = false;
      expectElementStyles(
        nativeElementFromFixture(fixture),
        visibleStyle,
        styler,
        true,
        true,
      );

      // mqActivation but the isHidden == false, so show it
      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        visibleStyle,
        styler,
        true,
        true,
      );

      // should hide with this activation
      fixture.componentInstance.isHidden = true;
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );
    });

    it('should restore display when the mediaQuery deactivates', () => {
      const visibleStyle = { display: 'inline-block' };
      createTestComponent(
        `<div [fxShow.xs]="!isHidden" style="display:inline-block"></div>`,
      );
      fixture.componentInstance.isHidden = true;
      expectElementStyles(
        nativeElementFromFixture(fixture),
        visibleStyle,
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
        visibleStyle,
        styler,
        true,
        true,
      );
    });

    it('should work oninit with responsive', () => {
      createTestComponent(`
        <div fxFlex fxShow="false" fxShow.gt-lg>
          Shown on devices larger than 1200px wide only.
        </div>`);

      mediaController.activate('gt-lg');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );

      mediaController.activate('lg');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      mediaController.activate('gt-lg');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });
  });

  describe('with fxShow.print features', () => {
    it('should support print', () => {
      createTestComponent(`
          <div [fxShow]="false" fxShow.print style="display: block;">
            This content to be shown ONLY when printing
          </div>
        `);

      mediaController.useOverlaps = true;
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      mediaController.activate('print');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'block' },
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
        true,
      );
    });
  });

  describe('with fxHide features', () => {
    it('should support hide and show', () => {
      createTestComponent(`
        <div fxHide fxShow.gt-md fxShow.print style="display: block;">
          This content to be shown ONLY when gt-sm
        </div>
      `);

      mediaController.useOverlaps = true;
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

      mediaController.activate('sm');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      mediaController.activate('print');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'block' },
        styler,
        true,
        true,
      );
    });

    it('should work with responsive and adding flex to parent', () => {
      createTestComponent(`
        <div fxHide fxShow.gt-sm>
          <div fxLayout="row" fxLayoutAlign="start center" fxFlex="0 1 auto">
            This content doesn't get hidden on small screen size!
          </div>
        </div>
      `);

      mediaController.useOverlaps = true;
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      mediaController.activate('gt-sm');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'flex' },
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
        true,
      );
    });

    it('should work with unknown elements', () => {
      createTestComponent(`
        <mat-form-field>
          <mat-label>foo</mat-label>
          <mat-label fxHide.xs el>bar</mat-label>
          <mat-select>
            <mat-option *ngFor="let option of [1,2,3]" [value]=option>
              option {{option}}
            </mat-option>
          </mat-select>
        </mat-form-field>
      `);

      const elSelector = '[el]';

      mediaController.useOverlaps = true;
      fixture.detectChanges();

      // NOTE: platform-server can't compute display for unknown elements
      if (isPlatformBrowser(platformId)) {
        expectElementStyles(
          fixture.debugElement.queryAll(By.css(elSelector))[0].nativeElement,
          {
            display: 'inline',
          },
          styler,
          false,
          true,
        );
      } else {
        expectElementStyles(
          fixture.debugElement.queryAll(By.css(elSelector))[0].nativeElement,
          {
            display: 'initial',
          },
          styler,
          true,
          true,
        );
      }

      mediaController.activate('xs');
      fixture.detectChanges();
      expectElementStyles(
        fixture.debugElement.queryAll(By.css(elSelector))[0].nativeElement,
        {
          display: 'none',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('lg');
      fixture.detectChanges();
      // NOTE: platform-server can't compute display for unknown elements
      if (isPlatformBrowser(platformId)) {
        expectElementStyles(
          fixture.debugElement.queryAll(By.css(elSelector))[0].nativeElement,
          {
            display: 'inline',
          },
          styler,
          false,
          true,
        );
      } else {
        expectElementStyles(
          fixture.debugElement.queryAll(By.css(elSelector))[0].nativeElement,
          {
            display: 'initial',
          },
          styler,
          true,
          true,
        );
      }
    });
  });

  describe('with custom breakpoints', () => {
    beforeEach(() => {
      // Configure testbed to prepare services
      TestBed.configureTestingModule({
        imports: [
          CommonModule,
          FxShowHideDirective,
          FlexLayoutModule.withConfig(
            {
              serverLoaded: true,
            },
            [
              {
                alias: 'sm-md',
                suffix: 'SmMd',
                mediaQuery:
                  'screen and (min-width: 720px) and (max-width: 839px)',
                overlapping: false,
              },
              {
                alias: 'sm.lg',
                suffix: 'SmLg',
                mediaQuery:
                  'screen and (min-width: 840px) and (max-width: 1000px)',
                overlapping: false,
              },
            ],
          ),
        ],
        providers: [MockMatchMediaProvider],
      });
    });
    afterEach(() => {
      mediaController.clearAll();
    });

    it('should respond to custom breakpoint', () => {
      createTestComponent(`
        <p fxFlex="100%" fxHide="true" fxShow.sm-md="true" fxShow.sm.lg="true"></p>
      `);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      mediaController.activate('sm-md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );

      mediaController.activate('sm');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        true,
      );

      mediaController.activate('sm.lg');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'none' },
        styler,
        true,
        false,
      );
    });
  });
});

const inputs = ['fxShow.sm-md', 'fxHide.sm-md', 'fxShow.sm.lg', 'fxHide.sm.lg'];
const selector = `[fxShow.sm-md], [fxHide.sm-md], [fxShow.sm.lg], [fxHide.sm.lg]`;

// Used to test custom breakpoint functionality
@Directive({ inputs, selector })
class FxShowHideDirective extends ShowHideDirective {
  protected override inputs = inputs;
}

// *****************************************************************
// Template Component
// *****************************************************************

@Component({
  selector: 'test-show-api',
  template: `<span>PlaceHolder Template HTML</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    CommonModule,
    MatFormFieldModule,
    FormsModule,
    MatSelectModule,
    MatLabel,
    ShowHideDirective,
    LayoutDirective,
    LayoutAlignDirective,
    FlexDirective,
    FxShowHideDirective,
  ],
})
class TestShowComponent implements OnInit {
  isVisible = 0;
  isHidden = false;
  menuOpen = true;

  constructor(public media: MediaObserver) {}
  ngOnInit(): void {}

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }
}
