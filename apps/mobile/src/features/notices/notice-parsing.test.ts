/**
 * What the notice schemas make of the server's production fixtures. Recorded
 * from the hand parsers before the zod port, which reproduces them unchanged.
 */
import { describe, expect, it } from 'vitest';
import { parseOrThrow } from '@skkuverse/shared';
import detail from './__fixtures__/notice-detail.json';
import blocksDetail from './__fixtures__/notice-detail.blocks.json';
import list from './__fixtures__/notice-list.json';
import listWithImage from './__fixtures__/notice-list.with-image.json';
import listWithListTitle from './__fixtures__/notice-list.with-list-title.json';
import tabs from './__fixtures__/notice-tabs.json';
import { noticeDetailSchema, noticePageSchema, noticeTabsSchema } from './notices.schema';

const envelope = (data: unknown) => ({ meta: { code: 200 }, data });

describe('the notice schemas over the server fixtures', () => {
  it('reads a notice page', () => {
    // Act
    const page = parseOrThrow(noticePageSchema, envelope(list.data).data, 'notices.page');

    // Assert
    expect(page).toMatchInlineSnapshot(`
      {
        "hasMore": true,
        "nextCursor": "eyJkIjoiMjAyNi0wOS0zMCIsImMiOiIyMDI2LTEwLTEyVDA1OjEwOjE2LjIwOFoiLCJpIjoiNmFiY2MxOGFiMGMyN2QzOTkwYmI4M2NiIn0",
        "notices": [
          {
            "articleNo": 140562,
            "date": "2026-10-14",
            "department": "성균관대_통합(장학)",
            "image": null,
            "listTitle": null,
            "sourceId": "skku-notice06",
            "title": "2027년도 두산연강재단 장학생 선발 안내",
            "views": 2723,
          },
          {
            "articleNo": 140575,
            "date": "2026-10-14",
            "department": "성균관대_통합(장학)",
            "image": null,
            "listTitle": null,
            "sourceId": "skku-notice06",
            "title": "(대학원)2026년도 동진장학연구재단 동진장학금 선발 안내",
            "views": 1630,
          },
        ],
      }
    `);
  });

  it('reads a notice page whose first item carries an image', () => {
    // Act
    const page = parseOrThrow(noticePageSchema, envelope(listWithImage.data).data, 'notices.page');

    // Assert
    expect(page.notices.map((notice) => notice.image)).toEqual([
      {
        url: 'https://www.skku.edu/_attach/image/2026/10/example-poster.png',
        referer: 'https://www.skku.edu/skku/campus/skk_comm/notice06.do?mode=view&articleNo=140562',
      },
      null,
    ]);
  });

  it('reads the tab configuration', () => {
    // Act
    const config = parseOrThrow(noticeTabsSchema, envelope(tabs.data).data, 'notices.tabs');

    // Assert
    expect(config).toMatchInlineSnapshot(`
      {
        "schemaVersion": 1,
        "tabs": [
          {
            "key": "dept",
            "label": "학과",
            "picker": {
              "campusDefaultIds": {
                "hssc": [],
                "nsc": [],
              },
              "defaultIds": [],
              "maxSelection": 5,
              "sources": [
                {
                  "campus": "nsc",
                  "college": "공과대학",
                  "excludeReason": null,
                  "excludeReasonText": null,
                  "id": "arch",
                  "name": "건축학과",
                  "noticeAvailable": true,
                },
                {
                  "campus": "nsc",
                  "college": "공과대학",
                  "excludeReason": "siteUnreachable",
                  "excludeReasonText": "학과 홈페이지에 연결이 되지 않아 공지를 가져올 수 없어요",
                  "id": "cheme",
                  "name": "화학공학과",
                  "noticeAvailable": false,
                },
              ],
            },
            "tabMode": "picker",
          },
          {
            "fixed": {
              "campus": "both",
              "name": "성균관대_통합(학사)",
              "sourceId": "skku-notice02",
            },
            "key": "academic",
            "label": "학사",
            "tabMode": "fixed",
          },
          {
            "key": "library",
            "label": "도서관",
            "picker": {
              "campusDefaultIds": {
                "hssc": [
                  "lib-hssc",
                ],
                "nsc": [
                  "lib-nsc",
                ],
              },
              "defaultIds": [],
              "maxSelection": 3,
              "sources": [
                {
                  "campus": "hssc",
                  "college": null,
                  "excludeReason": null,
                  "excludeReasonText": null,
                  "id": "lib-hssc",
                  "name": "중앙학술정보관",
                  "noticeAvailable": true,
                },
                {
                  "campus": "nsc",
                  "college": null,
                  "excludeReason": null,
                  "excludeReasonText": null,
                  "id": "lib-nsc",
                  "name": "삼성학술정보관",
                  "noticeAvailable": true,
                },
              ],
            },
            "tabMode": "picker",
          },
        ],
      }
    `);
  });

  it('reads a notice detail', () => {
    // Act
    const notice = parseOrThrow(noticeDetailSchema, envelope(detail.data).data, 'notices.detail');

    // Assert
    expect(notice).toMatchInlineSnapshot(`
      {
        "alsoPostedOn": [],
        "articleNo": 140482,
        "attachments": [
          {
            "name": "전남대학교 인공지능혁신융합대학사업단 2026학년도 동계 계절학기 학점교류 신청 안내.Zip",
            "url": "https://www.skku.edu/skku/campus/skk_comm/notice02.do?mode=download&articleNo=140482&attachNo=118217",
          },
        ],
        "audience": null,
        "brief": null,
        "contentMarkdown": "인공지능혁신융합대학사업의 협력교와 학점교류를 희망하는 학생은 아래 안내에 따라 신청하시기 바랍니다.

      ※ 학점교류 교과목의 학점 및 ‘전공’학점 인정여부는 소속학과에서 결정하는 사안입니다.  
      ※ 학점교류 희망 학생",
        "date": "2026-10-14",
        "department": "성균관대_통합(학사)",
        "isEdited": true,
        "refs": null,
        "schedule": null,
        "shareUrl": null,
        "sourceId": "skku-notice02",
        "sourceUrl": "https://www.skku.edu/skku/campus/skk_comm/notice02.do?mode=view&articleNo=140482&article.offset=0&articleLimit=10",
        "title": "[인공지능혁신융합대학사업] 2026학년도 인공지능혁신융합대학사업 겨울 계절학기 학점교류 수강 안내 (상시 업데이트)",
      }
    `);
  });
  it("reads a detail's brief, audience and refs, each link with its preview", () => {
    // Act
    const notice = parseOrThrow(noticeDetailSchema, envelope(blocksDetail.data).data, 'notices.detail');

    // Assert
    expect({ brief: notice.brief, audience: notice.audience, refs: notice.refs }).toMatchInlineSnapshot(`
      {
        "audience": {
          "level": {
            "include": [
              "grad",
            ],
          },
          "status": {
            "include": [
              "enrolled",
            ],
          },
        },
        "brief": {
          "bullets": [
            {
              "text": "이 장학금은 성적이 우수한 대학원 진학자의 등록금을 정해진 기간 동안 지원해요.",
            },
            {
              "text": "추천서에 지도교수와 학과장 서명을 받아 대학원 학과 사무실에 제출해요.",
            },
            {
              "text": "선발되면 학기마다 TA로 활동해야 하고, 활동하지 않으면 장학금이 지급되지 않아요.",
            },
          ],
          "language": "ko",
        },
        "refs": {
          "emails": [
            {
              "value": "grad@example.skku.edu",
            },
          ],
          "links": [
            {
              "domain": "example-department.skku.edu",
              "preview": {
                "siteName": "성균관대학교",
                "title": "성균관대학교 대학원 지원 안내",
              },
              "url": "www.example-department.skku.edu/apply",
            },
          ],
          "phones": [
            {
              "value": "02-740-1722",
            },
            {
              "value": "02-740-1729",
            },
          ],
        },
      }
    `);
  });

  it('reads the list title, and null when absent or not a string', () => {
    // Act
    const page = parseOrThrow(noticePageSchema, listWithListTitle.data, 'notices.page');
    const odd = parseOrThrow(
      noticePageSchema,
      { notices: [{ ...listWithListTitle.data.notices[0], listTitle: 7 }, { ...listWithListTitle.data.notices[1], listTitle: undefined }] },
      'notices.page',
    );

    // Assert
    expect(page.notices.map((n) => n.listTitle)).toEqual(['2027년도 두산연강재단 장학생 선발', null]);
    expect(odd.notices.map((n) => n.listTitle)).toEqual([null, null]);
  });
});
