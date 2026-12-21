before('Reset database', () => {
  cy.checkAppHealth()
  cy.resetDatabase()
})

describe('Broadly test what different user rights see', () => {
  describe('Admin visibility', () => {
    beforeEach('Login as admin with session caching', () => {
      cy.loginWithSession('testSu')
    })

    it('Sees new button in tableviews', () => {
      cy.visit('/locality')
      cy.get('#new-button').click()
      cy.contains('Time Unit')
      cy.contains('Creating new locality')
    })

    it('Does not see new button in Occurrence tableview', () => {
      cy.visit('/occurrence')
      cy.get('#new-button').should('not.exist')
    })

    it('Regions view shows correctly', () => {
      cy.visit('/region')
      cy.contains('region 4452477e')
      cy.get('[data-cy="table-row-1"]', { timeout: 10000 }).first().click()
      cy.contains('Regional Coordinators')
      cy.contains('prs')
      cy.get('[id="edit-button"]').should('exist')
      cy.get('[id="delete-button"]').should('exist')
    })

    it('Projects view shows correctly', () => {
      cy.visit('/project')
      cy.contains('Workgroup on Insectivores')
      cy.get('[data-cy="table-row-3"]', { timeout: 10000 }).first().click()
      cy.contains('Coordinator')
      cy.contains('NOW Database')
      cy.get('[id="edit-button"]').should('exist')
      cy.get('[id="delete-button"]').should('exist')
    })

    it('Time Bound view shows correctly', () => {
      cy.visit('/time-bound')
      cy.contains('C2N-y')
      cy.get('[data-cy="table-row-11"]', { timeout: 10000 }).first().click()
      cy.contains('Bound')
      cy.contains('1.778')
      cy.get('[id="edit-button"]').should('exist')
      cy.get('[id="delete-button"]').should('exist')
    })

    it('Email page opens', () => {
      cy.visit('/email')
      cy.contains('Send email')
    })
  })

  describe('EditUnrestricted visibility', () => {
    beforeEach('Login as EditUnrestricted with session caching', () => {
      cy.loginWithSession('testEu')
    })

    it('Sees new button in tableviews', () => {
      cy.visit('/locality')
      cy.contains('New').click()
      cy.contains('Time Unit')
      cy.contains('Creating new locality')
    })

    it('Time Bound view shows correctly (has access)', () => {
      cy.visit('/time-bound')
      cy.contains('C2N-y')
      cy.get('[data-cy="table-row-11"]', { timeout: 10000 }).first().click()
      cy.contains('Bound')
      cy.contains('1.778')
      cy.get('[id="edit-button"]').should('exist')
      cy.get('[id="delete-button"]').should('exist')
    })

    it('Direct routes to admin-only views do not work', () => {
      cy.pageForbidden('/region')
    })

    it('Sees edit button and does not see delete button in locality detail view', () => {
      cy.visit('locality/20920')
      cy.contains('Lantian-Shuijiazui')
      cy.get('[id="edit-button"]').should('exist')
      cy.get('[id="delete-button"]').should('not.exist')
    })

    it('Sees edit button but not delete button in reference detail view', () => {
      cy.visit('reference/10039')
      cy.contains('A new geomagnetic polarity time scale')
      cy.get('[id="edit-button"]').should('exist')
      cy.get('[id="delete-button"]').should('not.exist')
    })
  })

  describe('EditRestricted visibility', () => {
    beforeEach('Login as EditRestricted with session caching', () => {
      cy.loginWithSession('testEr')
    })

    it('Does not see time bounds in navbar and direct route does not work', () => {
      cy.contains('Time Bound').should('not.exist')
      cy.pageForbidden('/time-bound')
    })

    it('Sees new button for locality, species, and reference table views', () => {
      cy.visit('/locality')
      cy.contains('New').should('exist')
      cy.visit('/species')
      cy.contains('New').should('exist')
      cy.visit('/reference')
      cy.contains('New').should('exist')
    })

    it('Does not see the New button for time units', () => {
      cy.visit('/time-unit')
      cy.contains('New').should('not.exist')
      cy.pageForbidden('/time-unit/new')
    })

    it('Sees edit button but not delete button in locality and species detail views', () => {
      cy.visit('locality/20920')
      cy.contains('Lantian-Shuijiazui')
      cy.get('[id="edit-button"]').should('exist')
      cy.get('[id="delete-button"]').should('not.exist')

      cy.visit('species/21052')
      cy.contains('Simplomys simplicidens')
      cy.get('[id="edit-button"]').should('exist')
      cy.get('[id="delete-button"]').should('not.exist')
    })

    it('Sees edit button but not delete button in reference detail view', () => {
      cy.visit('reference/10039')
      cy.contains('A new geomagnetic polarity time scale')
      cy.get('[id="edit-button"]').should('exist')
      cy.get('[id="delete-button"]').should('not.exist')
    })

    it('Does not see edit or delete buttons in time unit detail view', () => {
      cy.visit('time-unit/bahean')
      cy.contains('Bahean')
      cy.get('[id="edit-button"]').should('not.exist')
      cy.get('[id="delete-button"]').should('not.exist')
    })
  })

  describe('Test unlogged visibility', () => {
    beforeEach('Ensure logout', () => {
      cy.clearAllLocalStorage()
      cy.visit('/')
      cy.contains('Login')
    })

    it('Does not see admin button in navbar', () => {
      cy.contains('Admin').should('not.exist')
    })

    it('Does not see time bounds in navbar', () => {
      cy.contains('Time Bound').should('not.exist')
    })

    it('Direct routes to protected views do not work', () => {
      cy.pageForbidden('/region')
      cy.pageForbidden('/time-bound')
      cy.pageForbidden('/museum')
      cy.pageForbidden('/museum/1')
      cy.pageForbidden('/project')
    })

    it('Does not see museums and projects in navbar', () => {
      cy.contains('Museums').should('not.exist')
      cy.contains('Projects').should('not.exist')
    })

    it('Direct route to project details does not work', () => {
      cy.pageForbidden('/project/1')
    })

    it('Direct routes to create new pages do not work', () => {
      cy.pageForbidden('/locality/new')
      cy.pageForbidden('/species/new')
      cy.pageForbidden('/reference/new')
      cy.pageForbidden('/time-unit/new')
      cy.pageForbidden('/time-bound/new')
      cy.pageForbidden('/person/new')
      cy.pageForbidden('/project/new')
      cy.pageForbidden('/region/new')
    })

    it('Does not see email page', () => {
      cy.pageForbidden('/email')
    })

    it('Does not see the New button in table view', () => {
      cy.visit('/locality')
      cy.contains('New').should('not.exist')
      cy.visit('/species')
      cy.contains('New').should('not.exist')
      cy.visit('/reference')
      cy.contains('New').should('not.exist')
      cy.visit('/time-unit')
      cy.contains('New').should('not.exist')
    })

    it('Does not see edit or delete buttons in detailview', () => {
      cy.visit('locality/20920')
      cy.contains('Lantian-Shuijiazui')
      cy.get('[id="edit-button"]').should('not.exist')
      cy.get('[id="delete-button"]').should('not.exist')
      cy.visit('species/21052')
      cy.contains('Simplomys simplicidens')
      cy.get('[id="edit-button"]').should('not.exist')
      cy.get('[id="delete-button"]').should('not.exist')
      cy.visit('reference/10039')
      cy.contains('A new geomagnetic polarity time scale')
      cy.get('[id="edit-button"]').should('not.exist')
      cy.get('[id="delete-button"]').should('not.exist')
      cy.visit('time-unit/bahean')
      cy.contains('Bahean')
      cy.get('[id="edit-button"]').should('not.exist')
      cy.get('[id="delete-button"]').should('not.exist')
    })
  })
})
